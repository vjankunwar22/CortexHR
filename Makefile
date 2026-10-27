.PHONY: up down dev
up:
	pnpm infra:up
down:
	pnpm infra:down
dev: up
	pnpm dev
