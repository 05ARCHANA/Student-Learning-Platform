const fs = require("fs");
const path = require("path");

const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");
const officeParser = require("officeparser");

async function extractDocumentText(filePath) {
    const extension = path.extname(filePath).toLowerCase();
    const buffer = fs.readFileSync(filePath);

    try {
        // PDF extraction
        if (extension === ".pdf") {
            const parser = new PDFParse({ data: buffer });

            try {
                const result = await parser.getText();
                return result.text;
            } finally {
                await parser.destroy();
            }
        }

        // DOCX extraction
        if (extension === ".docx") {
            const result = await mammoth.extractRawText({ buffer });
            return result.value;
        }

        // PPTX extraction
        if (extension === ".pptx") {
            const ast = await officeParser.parseOffice(buffer, {
                fileType: "pptx"
            });

            const result = await ast.to("text");
            return result.value;
        }

        throw new Error(
            "AI extraction currently supports PDF, DOCX and PPTX files only."
        );

    } catch (error) {
        console.error("Document extraction error:", error.message);
        throw new Error("Unable to extract text from the uploaded document.");
    }
}

module.exports = extractDocumentText;
