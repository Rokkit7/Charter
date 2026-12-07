import type { WorkspaceData } from '@/application/workspace-gateway';
import type { WorkspaceCommand } from '@/domain/workspace';
import { recordDecision, undoDecision } from '@/domain/labeling';

export type SaveTask = {
    command: WorkspaceCommand;
    message: string | null;
    focus?: string;
    optimistic: boolean;
    assigned?: WorkspaceCommand;
    resolve: (saved: boolean) => void;
};

export const staleStateCodes = ['revision_conflict', 'operation_conflict', 'account_changed'];

export function applyCommand(snapshot: WorkspaceData, command: WorkspaceCommand): WorkspaceData {
    const state =
        command.type === 'decision'
            ? recordDecision(snapshot.state, command.decision)
            : command.type === 'undo'
              ? undoDecision(snapshot.state)
              : { ...snapshot.state, activeTaxonomy: command.taxonomy_id };
    return { ...snapshot, state };
}

export function applyPending(snapshot: WorkspaceData, tasks: SaveTask[]) {
    return tasks.reduce(
        (current, task) => (task.optimistic ? applyCommand(current, task.command) : current),
        snapshot,
    );
}
