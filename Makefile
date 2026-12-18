SHELL := /bin/bash
COMPOSE := docker compose
NETWORK := arenacore-net
.PHONY: network clone up down logs ps smoke resilience clean help

help:
	@echo "Targets disponibles:"
	@echo "  make network    Crea la red Docker externa $(NETWORK) si no existe"
	@echo "  make clone      Inicializa/actualiza los submódulos en este checkout (o clona con DEST=...)"
	@echo "  make up         Construye y levanta el stack del Umbrella"
	@echo "  make down       Detiene y elimina los contenedores (conserva volúmenes)"
	@echo "  make logs       Muestra logs en seguimiento de todos los servicios"
	@echo "  make ps         Muestra el estado de los contenedores"
	@echo "  make smoke      Ejecuta scripts/smoke-test.sh (requiere 4 servicios arriba)"
	@echo "  make resilience Ejecuta scripts/resilience-test.sh"
	@echo "  make clean      docker compose down -v --remove-orphans (borra datos y clave RSA)"

network:
	@docker network inspect $(NETWORK) >/dev/null 2>&1 || docker network create $(NETWORK)
	@echo "Red $(NETWORK) lista"

clone:
	@if [ -n "$(DEST)" ]; then \
		./scripts/clone-all.sh "$(DEST)"; \
	else \
		./scripts/clone-all.sh; \
	fi

up: network
	$(COMPOSE) up --build -d

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f --tail=100

ps:
	$(COMPOSE) ps

smoke:
	./scripts/smoke-test.sh

resilience:
	./scripts/resilience-test.sh

clean:
	$(COMPOSE) down -v --remove-orphans
