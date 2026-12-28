FROM node:24-bookworm-slim
WORKDIR /app
COPY . .
RUN node build.cjs && node check.cjs && node keyboard.test.cjs && node controller.test.cjs
USER node
ENV DB_PATH=/data/arena.sqlite REQUIRE_DISK=1
EXPOSE 8080
CMD ["node","server.cjs"]
