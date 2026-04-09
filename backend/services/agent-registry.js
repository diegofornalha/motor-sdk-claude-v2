const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_FILE = path.join(__dirname, '..', 'data', 'agents.json');

class AgentRegistry {
  constructor() {
    this.agents = new Map();
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const data = fs.readJsonSync(DATA_FILE);
        for (const agent of data) {
          this.agents.set(agent.id, agent);
        }
        console.log(`📋 Agent Registry: loaded ${this.agents.size} agents`);
      }
    } catch (err) {
      console.warn('⚠️ Failed to load agents registry:', err.message);
    }
  }

  _save() {
    try {
      fs.ensureDirSync(path.dirname(DATA_FILE));
      fs.writeJsonSync(DATA_FILE, Array.from(this.agents.values()), { spaces: 2 });
    } catch (err) {
      console.error('❌ Failed to save agents registry:', err.message);
    }
  }

  register({ name, model, system, tools, mcpServers, skills, mode = 'local', cloudAgentId, environmentId, description, metadata }) {
    const id = uuidv4();
    const agent = {
      id,
      name,
      model: model || 'claude-sonnet-4-6',
      system: system || '',
      tools: tools || [],
      mcpServers: mcpServers || [],
      skills: skills || [],
      mode, // 'local' | 'cloud'
      cloudAgentId: cloudAgentId || null,
      environmentId: environmentId || null,
      description: description || '',
      metadata: metadata || {},
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    this.agents.set(id, agent);
    this._save();
    return agent;
  }

  get(id) {
    return this.agents.get(id) || null;
  }

  getByName(name) {
    for (const agent of this.agents.values()) {
      if (agent.name === name) return agent;
    }
    return null;
  }

  list() {
    return Array.from(this.agents.values());
  }

  update(id, changes) {
    const agent = this.agents.get(id);
    if (!agent) return null;

    const updated = { ...agent, ...changes, updatedAt: Date.now() };
    this.agents.set(id, updated);
    this._save();
    return updated;
  }

  delete(id) {
    const deleted = this.agents.delete(id);
    if (deleted) this._save();
    return deleted;
  }
}

module.exports = AgentRegistry;
