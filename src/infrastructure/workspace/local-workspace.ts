import { storageKeys } from '@/config/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkspaceData, WorkspaceGateway } from '@/application/workspace-gateway';
import { images } from '@/data/images';
import { taxonomies } from '@/data/taxonomies';
import type { WorkspaceCommand } from '@/domain/workspace';
import { validateWorkspaceState } from '@/domain/workspace-validation';
import {
    exportManifest,
    initialState,
    parseSavedState,
    recordDecision,
    undoDecision,
} from '@/domain/labeling';

// Preserve the original demo key/format so this refactor does not discard existing work.
const KEY = storageKeys.demo;

export class LocalWorkspace implements WorkspaceGateway {
    readonly kind = 'local' as const;
    private revision = 0;
    private data: WorkspaceData = {
        images,
        taxonomies,
        state: initialState,
        revision: 0,
        account: null,
        dataset: { id: 'demo', name: 'Sample dataset', revision: '1' },
    };
    private operations = new Set<string>();

    async load() {
        const raw = await AsyncStorage.getItem(KEY);
        const saved = raw ? parseSavedState(raw) : initialState;
        const activeTaxonomy =
            saved.activeTaxonomy === 'lan-liu-preview'
                ? 'lan-liu'
                : saved.activeTaxonomy === 'lo-preview'
                  ? 'lo'
                  : saved.activeTaxonomy;
        const decisions = saved.decisions.filter(
            (decision) =>
                decision.taxonomy_id !== 'lan-liu-preview' && decision.taxonomy_id !== 'lo-preview',
        );
        const state = { ...saved, activeTaxonomy, decisions };
        validateWorkspaceState(state, images, taxonomies);
        if (activeTaxonomy !== saved.activeTaxonomy || decisions.length !== saved.decisions.length)
            await AsyncStorage.setItem(KEY, JSON.stringify(state));
        this.data = { ...this.data, state, revision: this.revision };
        return this.data;
    }

    async execute(command: WorkspaceCommand) {
        if (this.operations.has(command.operation_id)) return this.data;
        const state =
            command.type === 'decision'
                ? recordDecision(this.data.state, command.decision)
                : command.type === 'undo'
                  ? undoDecision(this.data.state)
                  : {
                        ...this.data.state,
                        activeTaxonomy: command.taxonomy_id,
                    };
        validateWorkspaceState(state, images, taxonomies);
        await AsyncStorage.setItem(KEY, JSON.stringify(state));
        this.operations.add(command.operation_id);
        this.revision++;
        this.data = { ...this.data, state, revision: this.revision };
        return this.data;
    }

    async manifest() {
        return exportManifest(images, (await this.load()).state);
    }

    async logout() {}

    dispose() {}
}
