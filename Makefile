.PHONY: setup build test test-integration deploy
setup:
	npm ci
build:
	npm run build
test:
	npm test
test-integration:
	npm run test:integration
deploy:
	@echo 'Use the supported Sites deployment workflow (docs/deployment.md).'
	@echo 'Automated authenticated deployment is not validated; no deployment attempted.'
	@exit 1
