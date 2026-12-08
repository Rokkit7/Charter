import { cliCopy } from './content/en.ts';
import { config } from './config.ts';
import { openDatabase } from './persistence/database.ts';
import { AuthService } from './auth/auth.ts';
import { WorkspaceService } from './workspace/workspace.ts';
import { SqliteWorkspaceRepository } from './workspace/sqlite-workspace.ts';
import { createApi } from './http.ts';

const settings = config();
const database = openDatabase(settings.database);
const repository = new SqliteWorkspaceRepository(database);
const server = createApi({
    ...settings,
    auth: new AuthService(database),
    repository,
    workspace: new WorkspaceService(repository),
});
server.listen(settings.port, settings.host, () =>
    console.log(cliCopy.apiStarted(settings.host, settings.port)),
);
const stop = () =>
    server.close(() => {
        database.close();
        process.exit(0);
    });
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
