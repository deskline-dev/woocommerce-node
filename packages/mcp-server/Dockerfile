# Build context is the repository root: this package depends on the
# SDK in the root of woocommerce-node (file:../..).
#   docker build -f packages/mcp-server/Dockerfile -t deskline-woocommerce-mcp .
FROM node:20-alpine

WORKDIR /app
COPY . .

RUN npm install \
  && npm run build \
  && npm --prefix packages/mcp-server install

ENV DESKLINE_MCP_PORT=3000
EXPOSE 3000

# Stdio is the default entry, for MCP clients that launch the server
# themselves. For the HTTP entry, override the command with
#   node packages/mcp-server/src/http.js
CMD ["node", "packages/mcp-server/src/stdio.js"]
