import mongoose from "mongoose";

// Global singleton to prevent redundant connections in
// Next.js serverless environments where modules can be re-evaluated
declare global {
    var _mongooseConnection: { isConnected?: number } | undefined;
}

const connection: { isConnected?: number } = global._mongooseConnection ?? {};
if (!global._mongooseConnection) {
    global._mongooseConnection = connection;
}

export const dbConnect = async (): Promise<void> => {

    if (connection.isConnected) {
        return;
    }

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI environment variable is not defined");
    }

    try {
        const db = await mongoose.connect(process.env.MONGO_URI);
        connection.isConnected = db.connections[0].readyState;
        console.log("Database connected successfully");
    } catch (error) {
        console.error("Database connection failed:", error);
        // Throw so callers can return a proper HTTP 500 response
        // instead of crashing the entire Node.js process via process.exit(1)
        throw new Error(`Database connection failed: ${error}`);
    }
}