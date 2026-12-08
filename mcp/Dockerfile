FROM node:24-slim
WORKDIR /app
COPY mcp/package.json ./mcp/
WORKDIR /app/mcp
RUN npm install
WORKDIR /app
COPY mcp/src ./mcp/src
COPY shared ./shared
COPY src/pages/label-designer ./src/pages/label-designer
EXPOSE 8787
ENV MCP_HTTP_PORT=8787
CMD ["npx", "tsx", "mcp/src/http-server.ts"]