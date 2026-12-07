import serversJson from "./servers.json";
import { Server } from "./server";
import { Request, Response, Router } from "express";
import fs from "fs";
import { validationResult } from "express-validator";
import httpProxy from "express-http-proxy";

export interface ServerStatus {
    name: string;
    status: string;
}

export class ServerService {
    servers: Server[] = serversJson;

    getAll = (_: Request, res: Response) => {
        return res.json(this.servers)
    }

    private async pingServer(server: Server, timeoutMs = 2000): Promise<ServerStatus> {
        try {
            const response = await fetch(server.url, {
                signal: AbortSignal.timeout(timeoutMs),
            });

            await response.body?.cancel();

            return { name: server.name, status: "online" };
        } catch {
            return { name: server.name, status: "offline" };
        }
    }

    checkServersStatus = async (): Promise<ServerStatus[]> => {
        return Promise.all(this.servers.map((server) => this.pingServer(server)));
    }

    loadServers(router: Router) {
        this.servers.forEach((server: Server) =>
            router.use(server.path, httpProxy(server.url)));
    }

    save = (req: Request, res: Response) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array().map(e => e.msg) });
        }

        const { name, path, url } = req.body;

        const server = new Server(name, path, url);

        if (server.path && !server.path.startsWith("/"))
            server.path = "/" + server.path;

        if (this.servers.some(s => s.path == server.path))
            return res.status(400).json({ errors: ["Server already exists"] });

        this.servers.push(server);
        fs.writeFileSync("./servers.json", JSON.stringify(this.servers, null, 2));
        return res.json(this.servers);
    }

    delete = (req: Request, res: Response) => {
        let path = req.params.path;

        if (!path)
            return res.json(this.servers);

        if (!path.startsWith("/"))
            path = "/" + path;

        if (!this.servers.some(s => s.path == path))
            return res.json(this.servers);

        this.servers = this.servers.filter(s => s.path != path);
        fs.writeFileSync("./servers.json", JSON.stringify(this.servers, null, 2));
        return res.json(this.servers);
    }
}
