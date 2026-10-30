import { dbConnect } from "@/lib/DB";
import QuizModel from "@/models/Quiz";
import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/options";
import mongoose from "mongoose";


export async function GET(request: NextRequest) {
    try {
        await dbConnect();

        // ── Authorization ─────────────────────────────────────────────
        const session = await getServerSession(authOptions);
        const userId = session?.user.id;
        if (!userId) {
            return Response.json({
                success: false,
                message: "Unauthorized",
            }, { status: 401 });
        }
        const user = new mongoose.Types.ObjectId(userId);

        const id = request.nextUrl.searchParams.get('id');
        if (!id) {
            return Response.json({
                success: false,
                message: 'Quiz ID is required',
            }, { status: 400 });
        }

        // ── IDOR fix: verify ownership ────────────────────────────────
        const quiz = await QuizModel.findOne({
            _id: id,
            user: user,          // ← ownership check
        });

        if (!quiz) {
            return Response.json({
                success: false,
                message: 'Quiz not found',
            }, { status: 404 });
        }

        return Response.json({
            success: true,
            data: { quiz }
        })
    } catch (error) {
        console.error("Quiz result fetch error:", error);
        return Response.json({
            success: false,
            message: 'Quiz not found',
        }, { status: 500 });
    }
}