.PHONY: setup build test test-integration deploy
setup:
	@test -f .openai/hosting.json || cp .openai/hosting.example.json .openai/hosting.json
	npm install
build:
	npm run build
test:
	npm test
test-integration:
	npm run test:integration
deploy: build
	@echo 'Publish the existing local project with ChatGPT Sites (see docs/deployment.md).'
	@echo 'Automated authenticated deployment is not validated; no deployment attempted.'
	@exit 1
