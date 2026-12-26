import cookieParser from "cookie-parser";
import express from "express";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { authRouter } from "./auth/auth.router.ts";
import { loadOpenApiDocument } from "./docs/openapi.ts";
import { logger } from "./logger.ts";
import { mediaRouter } from "./media/media.router.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { notFound } from "./middleware/not-found.ts";

export const app = express();

app.use(
  pinoHttp({
    logger,
    customLogLevel: (_req, res, err) =>
      err !== undefined || res.statusCode >= 500 ? "error" : "info",
    serializers: {
      req: (req: { method: string; url: string }) => ({
        method: req.method,
        url: req.url,
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRouter);
app.use("/media", mediaRouter);

const openApiDocument = loadOpenApiDocument();
const swaggerUiOptions = {
  customSiteTitle: "Mediateka API docs",
  swaggerOptions: {
    withCredentials: true,
    requestInterceptor: (request: { credentials?: string }) => {
      request.credentials = "include";
      return request;
    },
  },
};

app.use("/docs", (req, res, next) => {
  if (req.originalUrl === "/docs" || req.originalUrl.startsWith("/docs?")) {
    res.redirect("/docs/");
    return;
  }
  next();
});
app.use("/docs", swaggerUi.serve);
app.get("/docs/", swaggerUi.setup(openApiDocument, swaggerUiOptions));

app.use(notFound);
app.use(errorHandler);
