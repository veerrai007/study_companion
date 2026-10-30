import { dbConnect } from "@/lib/DB";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/options";
import QuizModel from "@/models/Quiz";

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

        // ── IDOR fix: ensure quiz belongs to current user ─────────────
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

        // Strip correct answers so they are not exposed to the browser
        const quizForTaking = {
            ...quiz.toObject(),
            questions: quiz.questions.map((q: {
                _id: unknown;
                question: string;
                type: string;
                options: string[];
                topic: string;
                difficulty: string;
                points: number;
            }) => ({
                _id: q._id,
                question: q.question,
                type: q.type,
                options: q.options,
                topic: q.topic,
                difficulty: q.difficulty,
                points: q.points
                // correctAnswer and explanation intentionally omitted
            }))
        };

        return Response.json({
            success: true,
            data: {
                quiz: quizForTaking
            }
        }, { status: 200 })
    }
    catch (error) {

        console.error('Get quiz error:', error);
        return Response.json({
            success: false,
            message: 'Error fetching quiz'
        }, { status: 500 })

    }

}