import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/options";
import DocumentModel from "@/models/Document";
import { dbConnect } from "@/lib/DB";

export async function GET() {

    try {
        await dbConnect();

        const session = await getServerSession(authOptions);
        const user = session?.user.id;

        // Auth check BEFORE casting to ObjectId to avoid unhandled exception
        if (!user) {
            return Response.json({
                success: false,
                message: "Unauthorized",
            }, { status: 401 })
        }

        const mongooseID = new mongoose.Types.ObjectId(user);

        const documents = await DocumentModel.find({ user: mongooseID }).sort({ createdAt: -1 });

        // Empty list is not an error — return 200 with an empty array
        return Response.json({
            success: true,
            message: "Documents Fetched",
            data: {
                documents
            }
        }, { status: 200 })
    }
    catch (error) {
        console.error("Failed to fetch documents:", error);
        return Response.json({
            success: false,
            message: "Failed to fetch documents",
        }, { status: 500 })
    }
}