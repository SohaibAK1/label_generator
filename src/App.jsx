import React, { useState, useEffect } from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const LabelGenerator = () => {
  const [templateType, setTemplateType] = useState("carton");
  const [fontFamily, setFontFamily] = useState("Brotherton");
  const [isEditMode, setIsEditMode] = useState(false); // Toggle between Operator/Editor

  // --- THE NEW BRAIN: DYNAMIC FIELDS CONFIGURATION ---
  // We store ALL fields (Static and Dynamic) here.
  // "isDynamic": true means the Operator sees an input for it.
  // "val": The text to print (or the default value).
  const [templates, setTemplates] = useState({
    carton: [
      {
        id: 1,
        label: "Batch No",
        val: "MCG 12/02",
        x: 98,
        y: 201,
        size: 13,
        isDynamic: true,
      },
      {
        id: 2,
        label: "Packed On",
        val: "12/02/26",
        x: 101,
        y: 181,
        size: 15,
        isDynamic: true,
      },
      {
        id: 3,
        label: "Use By",
        val: "11/08/26",
        x: 76,
        y: 163.5,
        size: 15,
        isDynamic: true,
      },
      // Example of a Static Field you might add later:
      // { id: 4, label: "MRP", val: "Rs. 250", x: 50, y: 50, size: 12, isDynamic: false }
    ],
    unit: [
      {
        id: 1,
        label: "Batch No",
        val: "MCG 12/02",
        x: 55,
        y: 143,
        size: 9,
        isDynamic: true,
      },
      {
        id: 2,
        label: "Packed On",
        val: "12/02/26",
        x: 56,
        y: 128,
        size: 9,
        isDynamic: true,
      },
      {
        id: 3,
        label: "Use By",
        val: "11/08/26",
        x: 42,
        y: 113.5,
        size: 9,
        isDynamic: true,
      },
    ],
    custom: [
      {
        id: 1,
        label: "Batch No",
        val: "MCG 12/02",
        x: 80,
        y: 150,
        size: 12,
        isDynamic: true,
      },
      {
        id: 2,
        label: "Packed On",
        val: "12/02/26",
        x: 80,
        y: 130,
        size: 12,
        isDynamic: true,
      },
      {
        id: 3,
        label: "Use By",
        val: "11/08/26",
        x: 80,
        y: 110,
        size: 12,
        isDynamic: true,
      },
    ],
  });

  const [pdfUrl, setPdfUrl] = useState(null);

  // --- LOCAL STORAGE: Save Templates so edits aren't lost on refresh ---
  useEffect(() => {
    const savedTemplates = localStorage.getItem("labelTemplates");
    if (savedTemplates) {
      setTemplates(JSON.parse(savedTemplates));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("labelTemplates", JSON.stringify(templates));
  }, [templates]);

  // Handle Input Changes (Operator Mode)
  const handleValueChange = (id, newValue) => {
    setTemplates((prev) => {
      const newFields = prev[templateType].map((field) =>
        field.id === id ? { ...field, val: newValue } : field,
      );
      return { ...prev, [templateType]: newFields };
    });
  };

  // Handle Configuration Changes (Editor Mode)
  const handleConfigChange = (id, key, newValue) => {
    setTemplates((prev) => {
      const newFields = prev[templateType].map((field) =>
        field.id === id ? { ...field, [key]: newValue } : field,
      );
      return { ...prev, [templateType]: newFields };
    });
  };

  // Add a new Field
  const addNewField = () => {
    const newField = {
      id: Date.now(),
      label: "New Field",
      val: "Text Here",
      x: 50,
      y: 50,
      size: 10,
      isDynamic: false, // Default to static
    };
    setTemplates((prev) => ({
      ...prev,
      [templateType]: [...prev[templateType], newField],
    }));
  };

  // Delete a Field
  const deleteField = (id) => {
    if (confirm("Delete this field?")) {
      setTemplates((prev) => ({
        ...prev,
        [templateType]: prev[templateType].filter((f) => f.id !== id),
      }));
    }
  };

  const generatePDFBytes = async () => {
    try {
      let fileName = "";
      if (templateType === "carton") fileName = "carton_template.pdf";
      else if (templateType === "unit") fileName = "unit_template.pdf";
      else if (templateType === "custom") fileName = "custom_template.pdf";
      const existingPdfBytes = await fetch(`/${fileName}`).then((res) =>
        res.arrayBuffer(),
      );

      const pdfDoc = await PDFDocument.load(existingPdfBytes);
      pdfDoc.registerFontkit(fontkit);

      const pages = pdfDoc.getPages();
      const firstPage = pages[0];

      let font;
      if (fontFamily === "Brotherton") {
        try {
          const fontBytes = await fetch("/brotherton.ttf").then((res) => {
            if (!res.ok) throw new Error("Font not found");
            return res.arrayBuffer();
          });
          font = await pdfDoc.embedFont(fontBytes);
        } catch (e) {
          console.warn("Brotherton missing, using Helvetica");
          font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        }
      } else {
        let fontEmbed;
        if (fontFamily === "Courier") fontEmbed = StandardFonts.CourierBold;
        else if (fontFamily === "Times")
          fontEmbed = StandardFonts.TimesRomanBold;
        else fontEmbed = StandardFonts.HelveticaBold;
        font = await pdfDoc.embedFont(fontEmbed);
      }

      // --- LOOP THROUGH ALL FIELDS AND DRAW THEM ---
      templates[templateType].forEach((field) => {
        if (!field.val) return; // Skip empty
        firstPage.drawText(field.val, {
          x: parseFloat(field.x),
          y: parseFloat(field.y),
          size: parseFloat(field.size),
          font,
          color: rgb(0, 0, 0),
        });
      });

      return await pdfDoc.save();
    } catch (error) {
      console.error("Error generating PDF:", error);
      return null;
    }
  };

  useEffect(() => {
    const updatePreview = async () => {
      const pdfBytes = await generatePDFBytes();
      if (pdfBytes) {
        const blob = new Blob([pdfBytes], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
      }
    };
    const timer = setTimeout(updatePreview, 500);
    return () => clearTimeout(timer);
  }, [templates, templateType, fontFamily]);

  const downloadPDF = async () => {
    const pdfBytes = await generatePDFBytes();
    if (pdfBytes) {
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Label_${templateType}.pdf`;
      link.click();
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100vw",
        backgroundColor: "#eef2f5",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      <div
        style={{
          width: "1100px",
          height: "90vh",
          backgroundColor: "#fff",
          borderRadius: "12px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* --- HEADER --- */}
        <div
          style={{
            padding: "15px 30px",
            background: "#fff",
            borderBottom: "1px solid #eee",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <img
              src="/logo.png"
              alt="Logo"
              style={{ height: "40px", width: "auto" }}
            />
            <div>
              <h1 style={{ margin: 0, fontSize: "18px", color: "#2c3e50" }}>
                Mithila Naturals
              </h1>
              <span style={{ fontSize: "12px", color: "#95a5a6" }}>
                Label System
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            {/* EDIT MODE TOGGLE */}
            <label
              style={{
                fontSize: "12px",
                fontWeight: "bold",
                color: isEditMode ? "#d35400" : "#7f8c8d",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "5px",
                marginRight: "15px",
              }}
            >
              <input
                type="checkbox"
                checked={isEditMode}
                onChange={(e) => setIsEditMode(e.target.checked)}
              />
              EDIT TEMPLATE MODE
            </label>

            <button
              onClick={downloadPDF}
              style={{
                padding: "10px 25px",
                backgroundColor: "#47B749",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              DOWNLOAD PDF
            </button>
          </div>
        </div>

        {/* --- MAIN CONTENT SPLIT --- */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          {/* LEFT: CONTROLS */}
          <div
            style={{
              width: isEditMode ? "450px" : "350px",
              background: "#f8f9fa",
              borderRight: "1px solid #e9ecef",
              overflowY: "auto",
              padding: "20px",
            }}
          >
            {/* GLOBAL DROPDOWNS */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
              <div style={{ flex: 1 }}>
                <label
                  style={{
                    fontSize: "10px",
                    fontWeight: "bold",
                    color: "#95a5a6",
                    display: "block",
                    marginBottom: "5px",
                  }}
                >
                  TEMPLATE
                </label>
                <select
                  value={templateType}
                  onChange={(e) => setTemplateType(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #ced4da",
                  }}
                >
                  <option value="carton">Outer Carton (2.25kg)</option>
                  <option value="unit">Individual Unit (75g)</option>
                  <option value="custom">Custom Bag</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label
                  style={{
                    fontSize: "10px",
                    fontWeight: "bold",
                    color: "#95a5a6",
                    display: "block",
                    marginBottom: "5px",
                  }}
                >
                  FONT
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #ced4da",
                  }}
                >
                  <option value="Brotherton">Brotherton</option>
                  <option value="Helvetica">Helvetica</option>
                  <option value="Courier">Courier</option>
                </select>
              </div>
            </div>

            <hr
              style={{
                border: "none",
                borderTop: "1px solid #e0e0e0",
                margin: "20px 0",
              }}
            />

            {/* --- FIELDS LIST --- */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "15px" }}
            >
              {templates[templateType].map((field) => {
                // If in Operator mode, only show Dynamic fields
                if (!isEditMode && !field.isDynamic) return null;

                return (
                  <div
                    key={field.id}
                    style={{
                      background: "#fff",
                      padding: "12px",
                      borderRadius: "8px",
                      border: isEditMode
                        ? "1px dashed #3498db"
                        : "1px solid #e9ecef",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    }}
                  >
                    {/* Header of the Field Card */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      {isEditMode ? (
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) =>
                            handleConfigChange(
                              field.id,
                              "label",
                              e.target.value,
                            )
                          }
                          style={{
                            fontWeight: "bold",
                            border: "none",
                            borderBottom: "1px solid #ccc",
                            width: "120px",
                            fontSize: "12px",
                          }}
                        />
                      ) : (
                        <label
                          style={{
                            fontSize: "11px",
                            fontWeight: "bold",
                            color: "#7f8c8d",
                            textTransform: "uppercase",
                          }}
                        >
                          {field.label}
                        </label>
                      )}

                      {isEditMode && (
                        <button
                          onClick={() => deleteField(field.id)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "red",
                            cursor: "pointer",
                            fontSize: "16px",
                          }}
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {/* The Main Input Value */}
                    <input
                      type="text"
                      value={field.val}
                      onChange={(e) =>
                        handleValueChange(field.id, e.target.value)
                      }
                      placeholder={isEditMode ? "Default Value" : ""}
                      style={{
                        width: "100%",
                        padding: "8px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        fontWeight: "600",
                        color: "#333",
                        boxSizing: "border-box",
                      }}
                    />

                    {/* EDITOR CONTROLS (Only visible in Edit Mode) */}
                    {isEditMode && (
                      <div
                        style={{
                          marginTop: "10px",
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          gap: "5px",
                        }}
                      >
                        <div>
                          <label style={{ fontSize: "9px", color: "#aaa" }}>
                            Pos X
                          </label>
                          <input
                            type="number"
                            value={field.x}
                            onChange={(e) =>
                              handleConfigChange(
                                field.id,
                                "x",
                                parseFloat(e.target.value),
                              )
                            }
                            style={{
                              width: "100%",
                              padding: "4px",
                              border: "1px solid #eee",
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: "9px", color: "#aaa" }}>
                            Pos Y
                          </label>
                          <input
                            type="number"
                            value={field.y}
                            onChange={(e) =>
                              handleConfigChange(
                                field.id,
                                "y",
                                parseFloat(e.target.value),
                              )
                            }
                            style={{
                              width: "100%",
                              padding: "4px",
                              border: "1px solid #eee",
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: "9px", color: "#aaa" }}>
                            Size
                          </label>
                          <input
                            type="number"
                            value={field.size}
                            onChange={(e) =>
                              handleConfigChange(
                                field.id,
                                "size",
                                parseFloat(e.target.value),
                              )
                            }
                            style={{
                              width: "100%",
                              padding: "4px",
                              border: "1px solid #eee",
                            }}
                          />
                        </div>
                        <div
                          style={{ gridColumn: "1 / span 3", marginTop: "5px" }}
                        >
                          <label
                            style={{
                              fontSize: "11px",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              cursor: "pointer",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={field.isDynamic}
                              onChange={(e) =>
                                handleConfigChange(
                                  field.id,
                                  "isDynamic",
                                  e.target.checked,
                                )
                              }
                            />
                            Operator Can Edit?
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add Button */}
              {isEditMode && (
                <button
                  onClick={addNewField}
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: "#ecf0f1",
                    border: "2px dashed #bdc3c7",
                    borderRadius: "8px",
                    color: "#7f8c8d",
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  + Add Text Field
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: PREVIEW */}
          <div
            style={{
              flex: 1,
              background: "#525659",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {pdfUrl ? (
              <iframe
                src={`${pdfUrl}#view=FitV&toolbar=0&navpanes=0&scrollbar=0`}
                style={{ width: "100%", height: "100%", border: "none" }}
                title="Preview"
              />
            ) : (
              <div
                style={{
                  color: "white",
                  textAlign: "center",
                  marginTop: "100px",
                }}
              >
                Loading...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabelGenerator;
