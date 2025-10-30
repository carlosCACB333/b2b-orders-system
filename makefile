up:
	docker compose up --build

down:
	docker compose down -v

clean:
	docker compose down -v --rmi all --remove-orphans

lambda-up:
	cd lambda-orchestrator/ && npm install  && npm run dev

lambda-deploy:
	cd lambda-orchestrator/ && npm install && npm run deploy

up-prod:
	docker compose -f compose.prod.yml up --build -d
