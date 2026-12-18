import cors from "cors";

export function createCorsMiddleware(frontendOrigin: string) {
  return cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        callback(null, false);
        return;
      }
      callback(null, requestOrigin === frontendOrigin);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    exposedHeaders: ["Retry-After"],
    credentials: false,
  });
}
