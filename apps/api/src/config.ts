import dotenv from "dotenv";

dotenv.config();

export const config = {
  appName: process.env.APP_NAME ?? "Ste AL Aouda Edition Distribution Ben Arous",
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? "0.0.0.0",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
};
