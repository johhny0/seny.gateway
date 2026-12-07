import { EnvConfig } from "./envConfig";
import { ExpressService } from "./api/expressService";
import buildRoutes from "./routes";

//https://www.npmjs.com/package/http-proxy-middleware

//TODO: ADD TESTS
//TODO: ADD JWT
//TODO: ADD ORM

async function main() {
    const config = new EnvConfig();
    config.load();

    const expressService = new ExpressService()
    const app = expressService.config(config);

    app.use(await buildRoutes());

    app.listen(config.port, () => {
        console.log(`🔥 ${config.applicationName}. Server running at: ${config.host}:${config.port}`)
        console.log(`Swagger running at: ${config.host}:${config.port}/docs`)
    });
}

main();