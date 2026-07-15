FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY scripts ./scripts
COPY src ./src
COPY public ./public
RUN npm run generate:data
ENV PORT=3000
EXPOSE 3000
CMD ["node", "--import=tsx", "src/node.ts"]
