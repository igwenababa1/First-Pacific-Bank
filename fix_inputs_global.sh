cat << 'ENDFIX' >> index.html
<style>
    /* Force inputs to inherit correct contrast text colors globally if they miss utility classes */
    input, textarea, select {
        color: #09090b; /* zinc-950 */
    }
    .dark input, .dark textarea, .dark select {
        color: #ffffff;
    }
    input::placeholder, textarea::placeholder {
        color: #64748b; /* slate-500 */
    }
    .dark input::placeholder, .dark textarea::placeholder {
        color: #94a3b8; /* slate-400 */
    }
</style>
ENDFIX
