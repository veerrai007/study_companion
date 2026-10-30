import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/options";
import DocumentModel from "@/models/Document";
import { dbConnect } from "@/lib/DB";

export async function GET(request: NextRequest) {
    try {
        await dbConnect();

        const session = await getServerSession(authOptions);
        const userId = session?.user?.id;
        if (!userId) {
            return Response.json({
                success: false,
                message: "Unauthorized: User not logged in",
            }, { status: 401 });
        }

        const param = request.nextUrl.searchParams.get('id');
        if (!param || !mongoose.Types.ObjectId.isValid(param)) {
            return Response.json({
                success: false,
                message: "Invalid or missing document ID",
            }, { status: 400 });
        }

        const mongooseUserId = new mongoose.Types.ObjectId(userId);
        const document = await DocumentModel.findOneAndUpdate(
            { user: mongooseUserId, _id: new mongoose.Types.ObjectId(param) },
            { 
                $inc: { accessCount: 1 },
                $set: { lastAccessed: new Date() }
            },
            { returnDocument: 'after' }
        );

        if (!document) {
            return Response.json({
                success: false,
                message: "Document not found or access denied",
            }, { status: 404 });
        }

        return Response.json({
            success: true,
            message: "Document fetched successfully",
            data: {
                document: document,
                documentt: document // preserved for backwards compatibility with client page
            }
        }, { status: 200 });
    } catch (error) {
        console.error("Error in document-detail GET:", error);
        return Response.json({
            success: false,
            message: "Failed to fetch document",
        }, { status: 500 });
    }
}