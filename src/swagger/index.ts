import { Express } from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import swaggerDocument from './swagger.json';
import serversJson from "../servers/servers.json";

const swaggerUrls = serversJson.map(server => {
    const baseUrl = server.url.endsWith('/') ? server.url.slice(0, -1) : server.url;
    return `${baseUrl}/swagger`;
});

async function mergeSwagger() {
    const swaggerMerge: any = { ...swaggerDocument };

    for (const url of swaggerUrls) {
        try {
            const response = await fetch(url);
            if (!response.ok) continue;
            const data: any = await response.json();

            if (data.tags) {
                swaggerMerge.tags = [...swaggerMerge.tags, ...(data.tags || [])];
            }
            if (data.paths) {
                swaggerMerge.paths = { ...swaggerMerge.paths, ...(data.paths || {}) };
            }
            if (data.components) {
                swaggerMerge.components = { ...swaggerMerge.components, ...(data.components || {}) };
            }
        } catch (error) {
            console.warn(`Could not load swagger from ${url}:`, (error as Error).message);
        }
    }
    return swaggerMerge;
}

export async function buildSwagger() {
    const mergedSwagger = await mergeSwagger();
    const options: swaggerJsdoc.Options = {
        definition: mergedSwagger,
        apis: ['./src/routes.ts'],
    };

    return swaggerJsdoc(options);
}

export async function setupSwagger(app: Express) {
    const swaggerSpec = await buildSwagger();
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}
