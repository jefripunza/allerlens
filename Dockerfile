# Use the official Deno image as the builder stage
FROM denoland/deno:latest AS builder

WORKDIR /app

# Copy package configuration files to cache dependencies
COPY package.json package-lock.json* ./

# Install dependencies using Deno's native package manager
RUN deno install

# Copy the rest of the application source code
COPY . .

# Build the Next.js standalone application
RUN deno task build

# Ensure the public directory exists (even if empty) to prevent Docker copy failures
RUN mkdir -p public


# Use the official Deno image for the runner stage
FROM denoland/deno:latest AS runner

WORKDIR /app

# Set standard production environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy the built standalone application, static files, and public assets from the builder stage
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/.env ./.env

# Expose the default port
EXPOSE 3000

# Use a non-root user (provided by the official Deno image) for security
USER deno

# Run the standalone Next.js server using Deno
CMD ["deno", "run", "-A", "--unstable-detect-cjs", "server.js"]