<!-- Serverless Microservices Project with AWS CDK -->

This project implements 3 serverless microservices using AWS CDK with TypeScript:
- user-service: Manages user registration and authentication
- product-service: Handles product catalog and inventory
- order-service: Processes orders and integrates with user and product services

## Architecture
- AWS Lambda functions for serverless compute
- API Gateway for REST endpoints
- DynamoDB for data persistence
- Docker containers for local development
- GitHub Actions for CI/CD

## Development Guidelines
- Use TypeScript for all CDK infrastructure and Lambda functions
- Follow serverless best practices for stateless functions
- Use Docker for local development and testing
- Implement proper error handling and logging
- Use environment variables for configuration