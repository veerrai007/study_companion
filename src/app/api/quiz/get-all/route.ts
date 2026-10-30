import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/options";
import mongoose from "mongoose";
import QuizModel from "@/models/Quiz";
import { dbConnect } from "@/lib/DB";

export async function POST(request: NextRequest) {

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

        const { page = 1, limit = 12, subject, documentId } = await request.json();
        const pageNum = parseInt(String(page), 10);
        const limitNum = parseInt(String(limit), 10);
        const skip = (pageNum - 1) * limitNum;

        type QueryType = {
            user: mongoose.Types.ObjectId;
            subject?: RegExp;
            document?: string;
        }

        // ── IDOR fix: always scope to the current user ────────────────
        const query: QueryType = { user };
        if (subject) query.subject = new RegExp(subject, 'i');
        if (documentId) query.document = documentId;

        const quizzes = await QuizModel.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .select('-questions.correctAnswer -questions.explanation');

        const total = await QuizModel.countDocuments(query);

        return Response.json({
            success: true,
            data: {
                quizzes,
                pagination: {
                    current: pageNum,
                    total: Math.ceil(total / limitNum),
                    count: quizzes.length
                }
            }
        }, { status: 200 });
    }
    catch (error) {
        console.error('Get quizzes error:', error);
        return Response.json({
            success: false,
            message: 'Error fetching quizzes'
        }, { status: 500 });
    }
}