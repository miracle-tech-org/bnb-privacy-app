// pm2 config for the production API (used by scripts/deploy-vps.sh).
// PAYVEIL_NODE lets the API run on Node 22 while other pm2 apps on the server keep their own Node version.
module.exports = {
  apps: [
    {
      name: 'payveil-api',
      cwd: `${__dirname}/server`,
      script: 'src/index.js',
      interpreter: process.env.PAYVEIL_NODE || 'node',
      node_args: '--env-file=.env',
      max_memory_restart: '400M',
      time: true,
    },
  ],
}
