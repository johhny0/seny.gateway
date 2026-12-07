import { Router, Response } from 'express';
import { serverValidation } from "./validations/serverValidation";
import { ServerService } from "./servers/serverService";
import { setupSwagger } from './swagger';
import swaggerUi from 'swagger-ui-express';

export default async function buildRoutes() {
    const router = Router();
    const serverService = new ServerService();

    router.get("/", async (_, res: Response) => {
        const servers = await serverService.checkServersStatus();

        return res.json({
            msg: "Middleware Running! 🌉",
            servers,
        });
    });

    router.use('/docs', swaggerUi.serve, swaggerUi.setup(await setupSwagger()));

    router.get("/servers", serverService.getAll);

    router.post("/servers", serverValidation, serverService.save);

    router.delete("/servers/:path", serverService.delete);

    serverService.loadServers(router);

    router.all("/{*path}", (_, res: Response) =>
        res.status(404).json({
            msg: "Middleware: Route Does Not Exists! 🛑🤚"
        }));

    return router;
}
