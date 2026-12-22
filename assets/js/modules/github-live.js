// @ts-check
/**
 * Live data from the public GitHub API for each project row: when the repo
 * last got a commit, its stars, and the latest commit message (revealed on
 * hover). Results are cached for 30 minutes to stay far below GitHub's
 * anonymous rate limit (60 requests an hour). If anything fails, the rows stay
 * as they are and no new request is made for 10 minutes.
 */

const USER = 'unq0de';
const API = 'https://api.github.com';
const KEY = 'jbre:github:v1';
const TTL_MS = 30 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
const MAX_MESSAGE = 90;

/**
 * @typedef {object} Activity
 * @property {number} stars
 * @property {string} date ISO date of the latest commit
 * @property {string} message first line of the latest commit message
 */

export async function initGithubLive() {
  const rows = [...document.querySelectorAll('[data-repo]')].filter((el) => el instanceof HTMLElement);
  if (!rows.length) return;
  /** @type {Record<string, Activity>} */
  let data;
  try {
    data = await load(rows.map((row) => row.dataset.repo ?? ''));
  } catch {
    // Only a real request gets here, so reloading never extends the wait.
    writeCache(null);
    return;
  }
  for (const row of rows) {
    const activity = data[row.dataset.repo ?? ''];
    if (activity) fill(row, activity);
  }
}

/**
 * @param {string[]} names
 * @returns {Promise<Record<string, Activity>>}
 */
async function load(names) {
  const cached = readCache();
  if (cached === 'failed') return {};
  if (cached && names.every((name) => name in cached)) return cached;

  /** @type {{ name: string, stargazers_count: number }[]} */
  const repos = await get(`${API}/users/${USER}/repos?per_page=100`);
  /** @type {Record<string, Activity>} */
  const out = {};
  await Promise.all(names.map(async (name) => {
    const repo = repos.find((candidate) => candidate.name === name);
    if (!repo) return;
    /** @type {{ commit: { message: string, committer: { date: string } | null, author: { date: string } | null } }[]} */
    const commits = await get(`${API}/repos/${USER}/${encodeURIComponent(name)}/commits?per_page=1`);
    const latest = commits[0];
    const date = latest?.commit.committer?.date ?? latest?.commit.author?.date;
    if (!latest || !date) return;
    out[name] = { stars: repo.stargazers_count, date, message: latest.commit.message.split('\n')[0].trim() };
  }));
  writeCache(out);
  return out;
}

/**
 * @param {string} url
 * @returns {Promise<any>}
 */
async function get(url) {
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`GitHub ${response.status}`);
  return response.json();
}

/**
 * @param {HTMLElement} row
 * @param {Activity} activity
 */
function fill(row, activity) {
  const live = row.querySelector('[data-live]');
  if (live instanceof HTMLElement) {
    const stars = `${activity.stars} ${activity.stars === 1 ? 'star' : 'stars'}`;
    live.textContent = `Updated ${relative(activity.date)} · ${stars}`;
    live.hidden = false;
  }
  const commit = row.querySelector('[data-commit]');
  const message = row.querySelector('[data-commit-message]');
  if (commit instanceof HTMLElement && message && activity.message) {
    const text = activity.message;
    message.textContent = text.length > MAX_MESSAGE ? `${text.slice(0, MAX_MESSAGE - 1)}…` : text;
    commit.hidden = false;
  }
}

/** @type {[Intl.RelativeTimeFormatUnit, number][]} */
const UNITS = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** @param {string} iso */
function relative(iso) {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return format.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}

/** @returns {Record<string, Activity> | 'failed' | null} */
function readCache() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { time, data } = JSON.parse(raw);
    const age = Date.now() - time;
    if (data === null) return age < RETRY_MS ? 'failed' : null;
    return age < TTL_MS ? data : null;
  } catch {
    return null;
  }
}

/** @param {Record<string, Activity> | null} data null records a failure */
function writeCache(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ time: Date.now(), data }));
  } catch {
    // Storage can be blocked; the data is fetched again next time.
  }
}
