import { NextRequest, after } from "next/server";
import { join } from 'path'
import { writeFile } from "fs/promises";
import { sanitizeFilename } from "@/lib/utils";
import documentProcessor from "@/services/documentProcessor";
import { analyzeDocument } from "@/services/aiServices";
import DocumentModel from "@/models/Document";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/options";
import { dbConnect } from "@/lib/DB";
import mongoose from "mongoose";
import { tmpdir } from "os";

// ── Max upload size: 10 MB ─────────────────────────────────────────────────
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {

    try {

        const session = await getServerSession(authOptions)
        const user = session?.user.id
        if (!user) {
            return Response.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                { status: 401 }
            )
        }
        const mongooseID = new mongoose.Types.ObjectId(user)

        await dbConnect();
        const formData = await request.formData();
        const topic = formData.get('title') as string;
        const subject = formData.get('subject') as string;
        const file = formData.get('document') as File;

        if (!file) {
            return Response.json(
                {
                    success: false,
                    message: "No document uploaded!",
                },
                { status: 400 }
            )
        }

        // ── File size guard ────────────────────────────────────────────
        if (file.size > MAX_FILE_SIZE_BYTES) {
            return Response.json(
                {
                    success: false,
                    message: `File too large. Maximum allowed size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB.`,
                },
                { status: 413 }
            )
        }

        const fileType = documentProcessor.getFileType(file.type);

        if (fileType === 'unknown') {
            return Response.json(
                {
                    success: false,
                    message: "Unsupported file type. Please upload a PDF, DOCX, or TXT file.",
                },
                { status: 415 }
            )
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // ── Safe filename to prevent path traversal ────────────────────
        const safeFilename = sanitizeFilename(`${Date.now()}-${file.name}`);
        const filePath = join(tmpdir(), safeFilename);

        await writeFile(filePath, buffer);

        const document = new DocumentModel({
            user: mongooseID,
            topic,
            subject,
            filePath: filePath,
            fileType: fileType,
            originalFileName: file.name,
            status: 'pending',
        })
        await document.save();

        after(() => backgroundProcess(document._id));

        return Response.json(
            {
                success: true,
                message: "Document Uploaded",
                data: document
            },
            { status: 200 }
        )
    } catch (error) {
        console.error("Upload error:", error);
        return Response.json(
            {
                success: false,
                message: 'Error while uploading document',
            },
            { status: 500 }
        )
    }
}

async function backgroundProcess(documentId: typeof mongoose.Types.ObjectId) {

    try {

        await dbConnect();
        const document = await DocumentModel.findById(documentId);
        if (!document) return;

        // Mark as processing
        await DocumentModel.findByIdAndUpdate(documentId, { status: 'processing' });

        const rawContent = await documentProcessor.extractText(document.filePath, document.fileType)
        const content = documentProcessor.cleanText(rawContent)

        const analysis = await analyzeDocument(document.topic, document.subject, content)

        await DocumentModel.findByIdAndUpdate(documentId, {
            content: content,
            summary: analysis.summary,
            keyPoints: analysis.keyPoints,
            topics: analysis.topics,
            difficulty: analysis.difficulty,
            isProcessed: true,
            status: 'completed',      // ← state machine
            processingError: null,
        });

        console.log(`Document processed successfully: ${document.topic}`);
        documentProcessor.removeFile(document.filePath);
    }
    catch (error) {
        console.error(`Error processing document ${documentId}:`, error);

        // ── Record the failure so the frontend can stop polling ────────
        await DocumentModel.findByIdAndUpdate(documentId, {
            status: 'failed',
            processingError: error instanceof Error ? error.message : String(error),
        }).catch((e) => console.error("Failed to record document error state:", e));
    }

}