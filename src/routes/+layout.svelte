<script lang="ts">
	import './layout.css';
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<title>Noted Ur Time</title>
</svelte:head>

{@render children()}
