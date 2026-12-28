export type WorkspaceRole = 'owner' | 'admin' | 'member';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string | null;
    avatar_url?: string | null;
}

export interface WorkspaceOption {
    id: number;
    name: string;
    slug: string;
    pivot?: {
        role: WorkspaceRole;
    };
}

export interface WorkspaceProject {
    id: number;
    workspace_id: number;
    name: string;
    key: string;
    description: string | null;
    tasks_count?: number;
    completed_tasks_count?: number;
}

export interface Workspace {
    id: number;
    name: string;
    slug: string;
    owner_id: number;
    projects: WorkspaceProject[];
    users?: Pick<User, 'id' | 'name' | 'avatar_url'>[];
    users_count?: number;
    pivot?: {
        role: WorkspaceRole;
    };
}

export interface TaskComment {
    id: number;
    task_id: number;
    user_id: number | null;
    body: string;
    created_at: string;
    user: Pick<User, 'id' | 'name'> | null;
}

export interface AppNotification {
    id: string;
    data: {
        event: string;
        message: string;
        project_id: number;
        project_key: string;
        task_id: number | null;
        task_number: number | null;
        task_title: string | null;
        unread_count?: number;
        translation_key?: string;
        translation_replacements?: Record<string, string>;
    };
    read_at: string | null;
    created_at: string;
}

export interface ProjectActivity {
    id: number;
    action: string;
    description: string;
    task_id: number | null;
    properties: Record<string, unknown> | null;
    created_at: string;
    user: Pick<User, 'id' | 'name'> | null;
}

export type LabelColor =
    | 'zinc'
    | 'red'
    | 'amber'
    | 'green'
    | 'sky'
    | 'violet'
    | 'pink';

export interface TaskLabel {
    id: number;
    name: string;
    color: LabelColor;
}

export interface ChecklistItem {
    id: number;
    task_id: number;
    title: string;
    is_completed: boolean;
}

export interface AssignedTask {
    id: number;
    number: number;
    title: string;
    priority: TaskPriority;
    due_date: string | null;
    column: string;
    project: Pick<WorkspaceProject, 'id' | 'name' | 'key'>;
    workspace: string;
    labels: TaskLabel[];
    checklist_items_count: number;
    completed_checklist_items_count: number;
}

export interface BoardTask {
    id: number;
    project_id: number;
    column_id: number;
    creator_id: number | null;
    assignee_id: number | null;
    number: number;
    title: string;
    description: string | null;
    priority: TaskPriority;
    position: string;
    due_date: string | null;
    creator: Pick<User, 'id' | 'name'> | null;
    assignee: Pick<User, 'id' | 'name' | 'avatar_url'> | null;
    comments: TaskComment[];
    labels: TaskLabel[];
    checklist_items: ChecklistItem[];
}

export interface BoardColumn {
    id: number;
    project_id: number;
    name: string;
    position: string;
    tasks: BoardTask[];
}

export interface ProjectBoard {
    id: number;
    name: string;
    key: string;
    description: string | null;
    workspace_id: number;
}

export interface WorkspaceMember extends User {
    email: string;
    avatar_url?: string | null;
    pivot: {
        role: WorkspaceRole;
    };
}
