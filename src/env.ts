import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		static: true,
		schema: (value) => {
			if (!value) throw new Error('Set PUBLIC_SUPABASE_URL in the environment.');
			return value;
		}
	},
	PUBLIC_SUPABASE_ANON_KEY: {
		public: true,
		static: true,
		schema: (value) => {
			if (!value) throw new Error('Set PUBLIC_SUPABASE_ANON_KEY in the environment.');
			return value;
		}
	}
});
