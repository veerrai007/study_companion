import UserModel from "@/models/User";
import { dbConnect } from "@/lib/DB";
import { signupSchema } from "@/schema/SignupSchema";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = signupSchema.safeParse(body);

        if (!parsed.success) {
            return Response.json({
                success: false,
                message: parsed.error.issues?.[0]?.message || "Invalid input data",
            }, { status: 400 });
        }

        const { name, email, password } = parsed.data;

        await dbConnect();

        const emailExist = await UserModel.findOne({ email: email.toLowerCase() });
        if (emailExist) {
            return Response.json({
                success: false,
                message: "Email is already registered",
            }, { status: 409 });
        }

        const newUser = new UserModel({
            name,
            email: email.toLowerCase(),
            password
        });

        await newUser.save();

        return Response.json({
            success: true,
            message: "Account created successfully",
            data: {
                id: newUser._id.toString(),
                name: newUser.name,
                email: newUser.email
            }
        }, { status: 201 });

    } catch (error) {
        console.error("Sign-up error:", error);
        return Response.json({
            success: false,
            message: "Internal server error during registration",
        }, { status: 500 });
    }
}