import swaggerJsdoc from 'swagger-jsdoc';
import swaggerDocument from './swagger.json';
import serversJson from "../servers/servers.json";

const swaggerUrls = serversJson.map(server => {
    const baseUrl = server.url.endsWith('/') ? server.url.slice(0, -1) : server.url;
    return `${baseUrl}/swagger`;
});

async function fetchSwaggerSpec(url: string, timeoutMs = 2000): Promise<any | null> {
    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) return null;

        return await response.json();
    } catch (error) {
        console.warn(`Could not load swagger from ${url}:`, (error as Error).message);
        return null;
    }
}

async function mergeSwagger() {
    const swaggerMerge: any = {
        ...swaggerDocument,
        tags: [...(swaggerDocument.tags || [])],
        paths: { ...(swaggerDocument.paths || {}) },
        components: {
            ...(swaggerDocument.components || {}),
            schemas: { ...(swaggerDocument.components?.schemas || {}) },
            requestBodies: { ...(swaggerDocument.components?.requestBodies || {}) },
            securitySchemes: { ...(swaggerDocument.components?.securitySchemes || {}) },
        },
    };

    const specs = await Promise.all(swaggerUrls.map((url) => fetchSwaggerSpec(url)));

    for (const data of specs) {
        if (!data) continue;

        if (data.tags) {
            swaggerMerge.tags = [...swaggerMerge.tags, ...data.tags];
        }

        if (data.paths) {
            swaggerMerge.paths = { ...swaggerMerge.paths, ...data.paths };
        }

        if (data.components) {
            for (const [key, value] of Object.entries(data.components)) {
                if (value && typeof value === "object" && !Array.isArray(value)) {
                    swaggerMerge.components[key] = {
                        ...(swaggerMerge.components[key] || {}),
                        ...value,
                    };
                } else {
                    swaggerMerge.components[key] = value;
                }
            }
        }
    }

    return swaggerMerge;
}

export async function setupSwagger() {
    const mergedSwagger = await mergeSwagger();
    const options: swaggerJsdoc.Options = {
        definition: mergedSwagger,
        apis: ['./src/routes.ts'],
    };

    return swaggerJsdoc(options);
}
