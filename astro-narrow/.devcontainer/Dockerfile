FROM node:22-bookworm-slim

# Disable telemetry and set memory limits for 4GB RAM system
ENV ASTRO_TELEMETRY_DISABLED=1 \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS="--max-old-space-size=2560" \
    DEVCONTAINER=true

# Install basic development tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    less \
    sudo \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set up user permissions
ARG USERNAME=node
RUN echo "$USERNAME ALL=(root) NOPASSWD:ALL" > /etc/sudoers.d/$USERNAME \
    && chmod 0440 /etc/sudoers.d/$USERNAME

# Install pnpm globally
RUN npm install -g pnpm

# Set workspace directory and pre-create node_modules with proper ownership
WORKDIR /workspaces/website
RUN mkdir -p /workspaces/website/node_modules /workspaces/website/.astro \
    && chown -R node:node /workspaces/website

# Switch to node user
USER node

# Expose default Astro port
EXPOSE 4321

# Default startup command
CMD ["pnpm", "run", "dev", "--host", "0.0.0.0", "--allowed-hosts", "ikaldashev-blogg.ddnsfree.com"]
