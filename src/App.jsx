import React, { useState, useEffect } from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const LabelGenerator = () => {
  const [templateType, setTemplateType] = useState("carton");
  const [fontFamily, setFontFamily] = useState("Brotherton");
  const [isEditMode, setIsEditMode] = useState(false);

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

  useEffect(() => {
    const savedTemplates = localStorage.getItem("labelTemplates");
    if (savedTemplates) {
      setTemplates(JSON.parse(savedTemplates));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("labelTemplates", JSON.stringify(templates));
  }, [templates]);

  const handleValueChange = (id, newValue) => {
    setTemplates((prev) => {
      const newFields = prev[templateType].map((field) =>
        field.id === id ? { ...field, val: newValue } : field,
      );
      return { ...prev, [templateType]: newFields };
    });
  };

  const handleConfigChange = (id, key, newValue) => {
    setTemplates((prev) => {
      const newFields = prev[templateType].map((field) =>
        field.id === id ? { ...field, [key]: newValue } : field,
      );
      return { ...prev, [templateType]: newFields };
    });
  };

  const addNewField = () => {
    const newField = {
      id: Date.now(),
      label: "New Field",
      val: "Text Here",
      x: 50,
      y: 50,
      size: 10,
      isDynamic: false,
    };
    setTemplates((prev) => ({
      ...prev,
      [templateType]: [...prev[templateType], newField],
    }));
  };

  const deleteField = (id) => {
    if (window.confirm("Delete this field?")) {
      setTemplates((prev) => ({
        ...prev,
        [templateType]: prev[templateType].filter((f) => f.id !== id),
      }));
    }
  };

  const generatePDFBytes = async () => {
    try {
      let fileName = `${templateType}_template.pdf`;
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
          const fontBytes = await fetch("/brotherton.ttf").then((res) =>
            res.arrayBuffer(),
          );
          font = await pdfDoc.embedFont(fontBytes);
        } catch (e) {
          font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        }
      } else {
        const fontEmbed =
          fontFamily === "Courier"
            ? StandardFonts.CourierBold
            : fontFamily === "Times"
              ? StandardFonts.TimesRomanBold
              : StandardFonts.HelveticaBold;
        font = await pdfDoc.embedFont(fontEmbed);
      }

      templates[templateType].forEach((field) => {
        if (!field.val) return;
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
        colorScheme: "light", // FIX 1: Forces light mode for entire app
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

        {/* --- MAIN CONTENT --- */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <div
            style={{
              width: isEditMode ? "450px" : "350px",
              background: "#f8f9fa",
              borderRight: "1px solid #e9ecef",
              overflowY: "auto",
              padding: "20px",
            }}
          >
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
                    backgroundColor: "#fff",
                    color: "#333",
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
                    backgroundColor: "#fff",
                    color: "#333",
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

            <div
              style={{ display: "flex", flexDirection: "column", gap: "15px" }}
            >
              {templates[templateType].map((field) => {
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
                    }}
                  >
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
                            backgroundColor: "transparent",
                            color: "#333",
                          }}
                        />
                      ) : (
                        <label
                          style={{
                            fontSize: "11px",
                            fontWeight: "bold",
                            color: "#7f8c8d",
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
                    {/* FIX 2: Fixed input backgrounds and text colors */}
                    <input
                      type="text"
                      value={field.val}
                      onChange={(e) =>
                        handleValueChange(field.id, e.target.value)
                      }
                      style={{
                        width: "100%",
                        padding: "8px",
                        border: "1px solid #ddd",
                        borderRadius: "4px",
                        fontWeight: "600",
                        color: "#333",
                        backgroundColor: "#ffffff", // Explicit white
                        colorScheme: "light", // Prevents inversion
                      }}
                    />
                    {isEditMode && (
                      <div
                        style={{
                          marginTop: "10px",
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          gap: "5px",
                        }}
                      >
                        {["x", "y", "size"].map((key) => (
                          <div key={key}>
                            <label
                              style={{
                                fontSize: "9px",
                                color: "#aaa",
                                textTransform: "capitalize",
                              }}
                            >
                              {key}
                            </label>
                            <input
                              type="number"
                              value={field[key]}
                              onChange={(e) =>
                                handleConfigChange(
                                  field.id,
                                  key,
                                  parseFloat(e.target.value),
                                )
                              }
                              style={{
                                width: "100%",
                                padding: "4px",
                                border: "1px solid #eee",
                                backgroundColor: "#fff",
                                color: "#333",
                              }}
                            />
                          </div>
                        ))}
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
                              color: "#333",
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

          {/* PREVIEW */}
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
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                  backgroundColor: "white", // FIX 3: Background for iframe
                  colorScheme: "light",
                }}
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
