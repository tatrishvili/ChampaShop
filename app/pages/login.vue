<script setup lang="ts">
// The sign-in page moved to /connexion (F9). This route keeps old links and
// bookmarks working, query string included (?redirect=…).
definePageMeta({
  redirect: (to) => ({ path: '/connexion', query: to.query })
})
</script>

<template>
  <div />
</template>
