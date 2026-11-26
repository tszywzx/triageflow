import { defineConfig } from '@playwright/test'
import { chromiumLaunchOptions } from 'deepspace/testing'

export default defineConfig({
  testDir: '.',
  testMatch: 'live-check.spec.ts',
  timeout: 60_000,
  use: {
    baseURL: 'https://triageflow.app.space',
    headless: true,
    launchOptions: chromiumLaunchOptions(),
  },
})
