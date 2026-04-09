const Anthropic = require('@anthropic-ai/sdk');

class ManagedAgentsService {
  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ ANTHROPIC_API_KEY not set — cloud mode disabled');
      this.client = null;
      return;
    }
    this.client = new Anthropic({ apiKey });
    this.betaHeader = 'managed-agents-2026-04-01';
    console.log('☁️ Managed Agents Service initialized');
  }

  isAvailable() {
    return !!this.client;
  }

  // ── Agents ──

  async createAgent({ name, model, system, tools, mcpServers, skills, callableAgents, description, metadata }) {
    const body = { name, model };
    if (system) body.system = system;
    if (description) body.description = description;
    if (metadata) body.metadata = metadata;
    if (tools) body.tools = tools;
    if (mcpServers) body.mcp_servers = mcpServers;
    if (skills) body.skills = skills;
    if (callableAgents) body.callable_agents = callableAgents;

    return this.client.beta.agents.create(body);
  }

  async updateAgent(agentId, { version, ...fields }) {
    return this.client.beta.agents.update(agentId, { version, ...fields });
  }

  async getAgent(agentId) {
    return this.client.beta.agents.retrieve(agentId);
  }

  async listAgents() {
    return this.client.beta.agents.list();
  }

  async archiveAgent(agentId) {
    return this.client.beta.agents.archive(agentId);
  }

  async listAgentVersions(agentId) {
    return this.client.beta.agents.versions.list(agentId);
  }

  // ── Environments ──

  async createEnvironment({ name, packages, networking }) {
    const config = { type: 'cloud' };
    if (packages) config.packages = packages;
    if (networking) config.networking = networking;
    else config.networking = { type: 'unrestricted' };

    return this.client.beta.environments.create({ name, config });
  }

  async listEnvironments() {
    return this.client.beta.environments.list();
  }

  async getEnvironment(envId) {
    return this.client.beta.environments.retrieve(envId);
  }

  async archiveEnvironment(envId) {
    return this.client.beta.environments.archive(envId);
  }

  // ── Sessions ──

  async createSession({ agentId, environmentId, vaultIds, resources, title }) {
    const body = { agent: agentId, environment_id: environmentId };
    if (vaultIds) body.vault_ids = vaultIds;
    if (resources) body.resources = resources;
    if (title) body.title = title;

    return this.client.beta.sessions.create(body);
  }

  async getSession(sessionId) {
    return this.client.beta.sessions.retrieve(sessionId);
  }

  async listSessions() {
    return this.client.beta.sessions.list();
  }

  async archiveSession(sessionId) {
    return this.client.beta.sessions.archive(sessionId);
  }

  async deleteSession(sessionId) {
    return this.client.beta.sessions.delete(sessionId);
  }

  // ── Events ──

  async sendEvents(sessionId, events) {
    return this.client.beta.sessions.events.send(sessionId, { events });
  }

  async sendMessage(sessionId, text) {
    return this.sendEvents(sessionId, [{
      type: 'user.message',
      content: [{ type: 'text', text }]
    }]);
  }

  async sendInterrupt(sessionId) {
    return this.sendEvents(sessionId, [{ type: 'user.interrupt' }]);
  }

  async sendToolConfirmation(sessionId, toolUseId, result, denyMessage) {
    const event = {
      type: 'user.tool_confirmation',
      tool_use_id: toolUseId,
      result
    };
    if (denyMessage) event.deny_message = denyMessage;
    return this.sendEvents(sessionId, [event]);
  }

  async sendCustomToolResult(sessionId, customToolUseId, content) {
    return this.sendEvents(sessionId, [{
      type: 'user.custom_tool_result',
      custom_tool_use_id: customToolUseId,
      content: [{ type: 'text', text: typeof content === 'string' ? content : JSON.stringify(content) }]
    }]);
  }

  async listEvents(sessionId) {
    return this.client.beta.sessions.events.list(sessionId);
  }

  streamEvents(sessionId) {
    return this.client.beta.sessions.events.stream(sessionId);
  }

  // ── Vaults & Credentials ──

  async createVault({ displayName, metadata }) {
    return this.client.beta.vaults.create({ display_name: displayName, metadata });
  }

  async listVaults() {
    return this.client.beta.vaults.list();
  }

  async addCredential(vaultId, { displayName, auth }) {
    return this.client.beta.vaults.credentials.create(vaultId, {
      display_name: displayName,
      auth
    });
  }

  // ── Files ──

  async uploadFile(filePath) {
    const fs = require('fs');
    return this.client.beta.files.upload({ file: fs.createReadStream(filePath) });
  }

  async listFiles(scopeId) {
    const params = {};
    if (scopeId) params.scope_id = scopeId;
    return this.client.beta.files.list(params);
  }

  async downloadFile(fileId) {
    return this.client.beta.files.download(fileId);
  }
}

module.exports = ManagedAgentsService;
