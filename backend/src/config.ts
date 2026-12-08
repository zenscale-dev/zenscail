import "dotenv/config";

function need(name: string): string {
    const value = process.env[name];

    if (!value) throw new Error(`env is missing ${name}`);

    return value;
}

export const cfg = {
    port: Number(process.env.port ?? 4000),
    mongoUri: need("MONGO_URI"),
      prod: process.env.NODE_ENV === "production",
        jwtSecret: need("JWT_SECRET"),


      apiBaseUrl: process.env.API_BASE_URL ?? "http://localhost:4000",
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  google: { clientId: need("GOOGLE_CLIENT_ID"), clientSecret: need("GOOGLE_CLIENT_SECRET") },
};