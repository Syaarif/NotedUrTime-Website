import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$app/env/public';

type Table<Row, Insert> = {
	Row: Row;
	Insert: Insert;
	Update: Partial<Insert>;
	Relationships: [];
};

export interface Database {
	public: {
		Tables: {
			profiles: Table<
				{
					id: string;
					username: string;
					display_name: string;
					total_xp: number;
					streak: number;
					active_tree_id: string | null;
					avatar_color: string;
				},
				{
					id: string;
					username: string;
					display_name: string;
					total_xp?: number;
					streak?: number;
					active_tree_id?: string | null;
					avatar_color?: string;
				}
			>;
			trees: Table<
				{
					id: string;
					user_id: string;
					type: string;
					xp: number;
					stage: number;
					is_active: boolean;
					is_maxed: boolean;
					maxed_at: string | null;
				},
				{
					id?: string;
					user_id: string;
					type: string;
					xp: number;
					stage: number;
					is_active: boolean;
					is_maxed: boolean;
					maxed_at?: string | null;
				}
			>;
			quests: Table<
				{
					id: string;
					user_id: string;
					tree_id: string | null;
					title: string;
					start_time: string;
					end_time: string;
					tag: string;
					xp: number;
					done: boolean;
					completed_at: string | null;
				},
				{
					id?: string;
					user_id: string;
					tree_id: string | null;
					title: string;
					start_time: string;
					end_time: string;
					tag: string;
					xp: number;
					done: boolean;
					completed_at?: string | null;
				}
			>;
			friendships: Table<
				{
					id: string;
					user_id: string;
					friend_id: string;
					status: string;
				},
				{
					id?: string;
					user_id: string;
					friend_id: string;
					status: string;
				}
			>;
			messages: Table<
				{
					id: string;
					sender_id: string;
					receiver_id: string;
					content: string;
					created_at: string;
				},
				{
					id?: string;
					sender_id: string;
					receiver_id: string;
					content: string;
					created_at?: string;
				}
			>;
		};
		Views: { [_ in never]: never };
		Functions: { [_ in never]: never };
		Enums: { [_ in never]: never };
		CompositeTypes: { [_ in never]: never };
	};
}

export const supabase = createClient<Database>(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);