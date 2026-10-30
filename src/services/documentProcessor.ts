import fs from 'fs/promises';
import mammoth from 'mammoth';
import PDFParser from 'pdf2json';

interface PDFParserInstance {
    on(event: string, callback: (...args: unknown[]) => void): void;
    getRawTextContent(): string;
    loadPDF(filePath: string): void;
}

class DocumentProcessor {

    async extractText(filePath: string, fileType: string): Promise<string> {
        try {
            switch (fileType) {
                case 'txt':
                    return await this.extractFromTxt(filePath);
                case 'pdf':
                    return await this.extractFromPdf(filePath);
                case 'docx':
                    return await this.extractFromDocx(filePath);
                default:
                    throw new Error(`Unsupported file type: ${fileType}`);
            }
        } catch (error) {
            console.error(`Error extracting text from ${fileType}:`, error);
            throw new Error(`Failed to process ${fileType} file`);
        }
    }

    async extractFromTxt(filePath: string): Promise<string> {
        const buffer = await fs.readFile(filePath);
        return buffer.toString('utf-8');
    }

    async extractFromPdf(filePath: string): Promise<string> {
        const pdfParser = new (PDFParser as unknown as { new (context: null, needRawText: number): PDFParserInstance })(null, 1);

        return new Promise((resolve, reject) => {
            pdfParser.on('pdfParser_dataReady', () => {
                const textContent = pdfParser.getRawTextContent();
                resolve(textContent);
            });

            pdfParser.on('pdfParser_dataError', (error: unknown) => {
                reject(error);
            });

            pdfParser.loadPDF(filePath);
        });
    }

    async extractFromDocx(filePath: string): Promise<string> {
        const buffer = await fs.readFile(filePath);
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
    }

    async removeFile(filePath: string): Promise<void> {
        try {
            await fs.unlink(filePath);
        } catch (err) {
            console.error("Failed to delete temp file:", err);
        }
    }

    getFileType(mimetype: string): string {
        const typeMap: Record<string, string> = {
            'text/plain': 'txt',
            'application/pdf': 'pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
            'application/msword': 'docx',
            'image/jpeg': 'image',
            'image/png': 'image',
            'image/jpg': 'image'
        };
        return typeMap[mimetype] || 'unknown';
    }

    cleanText(text: string): string {
        if (!text) return '';

        return text
            .replace(/\s+/g, ' ') // Replace multiple spaces with single space
            .replace(/\n\s*\n/g, '\n') // Remove empty lines
            .trim();
    }
}

const documentProcessor = new DocumentProcessor();
export default documentProcessor;