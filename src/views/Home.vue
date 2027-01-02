<template>
  <div class="adventure">
    <header class="page-heading">
      <div class="hero-heading">
        <span v-if="game.hero" class="hero-portrait"><PixelSprite :name="heroSprite" /></span>
        <div><h1>{{ locationName }}</h1>
          <p v-if="game.hero" class="hero-name">{{ game.hero.name }} · {{ styleName }}</p>
        </div>
        <button v-if="!activeEnemy && !editingHero && (game.hero || skippedHero)" ref="editHero" class="secondary" @click="editHero">{{ game.hero ? 'Edit hero' : 'Name hero' }}</button>
      </div>
      <p class="save-status" role="status">{{ saveStatus }}</p>
    </header>

    <form v-if="!activeEnemy && (editingHero || (!game.hero && !skippedHero))" class="hero-setup" aria-labelledby="hero-heading" @submit.prevent="saveHero">
      <h2 id="hero-heading">{{ game.hero ? 'Edit your hero' : 'Choose your hero' }}</h2>
      <label for="hero-name">Hero name</label>
      <input id="hero-name" ref="heroName" v-model="heroName" required maxlength="24" autocomplete="off" placeholder="Enter a name" />
      <fieldset>
        <legend>Avatar (appearance only)</legend>
        <div class="avatar-options">
          <label v-for="(sprite, avatar) in avatars" :key="avatar">
            <input type="radio" v-model="heroAvatar" name="hero-avatar" :value="avatar" />
            <span class="avatar-preview"><PixelSprite :name="sprite" /></span>{{ avatar === 'male' ? 'Male' : 'Female' }}
          </label>
        </div>
      </fieldset>
      <div class="actions">
        <button type="submit" :disabled="!heroName.trim()">{{ game.hero ? 'Save hero' : 'Begin adventure' }}</button>
        <button type="button" class="secondary" @click="cancelHero">{{ game.hero ? 'Cancel' : 'Not now' }}</button>
      </div>
      <p v-if="heroMessage" role="alert">{{ heroMessage }}</p>
    </form>

    <section v-if="finalBossDefeated && showCompletion && !expeditionAvailable" ref="completion" class="completion" tabindex="-1" aria-labelledby="completion-heading">
      <span class="completion-sprite"><PixelSprite name="citadel-regent" /></span>
      <div>
        <h2 id="completion-heading">Oakwood is saved!</h2>
        <p>The Dark Citadel regent has fallen. {{ game.hero ? game.hero.name + ', you' : 'You' }} completed the main adventure at level {{ game.level }}.</p>
        <p>{{ game.statistics.victories }} victories · {{ game.statistics.steps }} steps · {{ game.xp }} XP</p>
        <p v-if="questStatus(finalQuestId) !== 'Claimed'">Return to Elder Mira to claim the final reward.</p>
        <button @click="continueAdventure">Continue exploring</button>
      </div>
    </section>

    <section class="stats" aria-label="Character statistics">
      <div class="stat">
        <span>Health</span>
        <strong>{{ game.hp }} <small>/ {{ maximumHealth }}</small></strong>
        <progress :value="game.hp" :max="maximumHealth" aria-label="Health"></progress>
      </div>
      <div class="stat">
        <span>{{ game.level > campaignLevelCap ? 'Mastery level' : 'Level' }}</span>
        <strong>{{ game.level }}</strong>
        <small>Attack: {{ playerAttack }} · Defence: {{ playerDefence }}</small>
      </div>
      <div class="stat">
        <span>Gold</span>
        <strong class="gold">{{ game.gold }}</strong>
      </div>
      <div class="stat">
        <span>Experience</span>
        <strong>{{ game.xp }} <small>XP</small></strong>
        <template v-if="nextLevelXp !== null">
          <progress :value="Math.max(0, game.xp - levelStartXp)" :max="nextLevelXp - levelStartXp" aria-label="Experience towards next level"></progress>
          <small>{{ nextLevelXp - game.xp }} XP to level {{ game.level + 1 }}</small>
        </template>
        <small v-else>{{ expeditionAvailable ? 'Max level reached' : 'Mastery unlocks after the final quest reward' }}</small>
      </div>
    </section>

    <div class="dashboard">
      <div class="world-column">
        <section class="world" aria-labelledby="location-heading">
          <div v-if="session.saveWarning" class="save-warning">
            <p role="alert"><strong>Progress may be lost.</strong> {{ session.saveWarning }} Download a backup before reloading. You can still play manually.</p>
            <div class="actions">
              <button class="secondary" @click="downloadSave">Download current backup</button>
              <button class="secondary" @click="retrySave">Retry save</button>
            </div>
            <p v-if="fileMessage" role="status">{{ fileMessage }}</p>
          </div>
          <div v-if="!inRuin" v-show="!activeEnemy" ref="movement" class="movement-area" tabindex="0"
               :aria-label="regionNames[game.location] + ' movement'" role="region" :aria-describedby="guidance ? 'map-objective movement-help' : 'movement-help'" @keydown="handleMovementKey">
            <div v-if="guidance" id="map-objective" class="map-objective">
              <span>★ {{ guidance.text }}<span v-if="guidance.progress"> · {{ guidance.progress }}</span><span v-if="guidance.travel"> · {{ guidance.travel }}</span><strong v-if="routeHint">{{ routeHint.text }}</strong></span>
              <div class="guide-actions">
                <button v-if="objectiveWalk?.length" class="secondary" :disabled="walking || !!session.saveWarning" @click="previewObjective">Walk to objective · {{ objectiveWalk.length }} {{ objectiveWalk.length === 1 ? 'step' : 'steps' }}</button>
                <button class="secondary guide-dismiss" aria-label="Hide journey guide" @click="dismissGuide">Hide</button>
              </div>
            </div>
            <VillageMap ref="map" :hero-sprite="heroSprite" :clue="nextStoryClue" :objective="guidance?.marker" :destination="destination" :route="travelPath || []" :walking="walking" :disabled="!game.hp || !!game.enemy" :animate="preferences.motion" @select-tile="selectDestination" @walk="startWalk" @cancel="cancelWalk" :position="game.position" :location="game.location" :enemy="activeEnemy" :cave-unlocked="caveUnlocked" :ironpeak-unlocked="ironpeakUnlocked" :boss-defeated="bossDefeated" :citadel-unlocked="citadelUnlocked" :final-boss-defeated="finalBossDefeated" />
            <p id="movement-help" class="movement-help">{{ game.enemy ? 'Finish the encounter or return and rest before moving.' : !game.hp ? 'Return and rest before moving.' : 'Focus this area and use arrow keys or WASD, tap a direction, or select a destination.' }}</p>
            <div v-if="!activeEnemy" class="movement-controls" role="group" aria-label="Move around region">
              <button v-for="(arrow, direction) in { up: '↑', left: '←', down: '↓', right: '→' }" :key="direction"
                      class="secondary" :class="['direction-' + direction, { suggested: routeHint?.direction === direction }]" :disabled="!game.hp || !!game.enemy" :aria-label="'Move ' + direction" @click="move(direction)">
                <span aria-hidden="true">{{ arrow }}</span>
              </button>
            </div>
            <p class="movement-status" role="status">{{ movementStatus }}</p>
          </div>
          <div class="world-content">
            <div class="world-heading">
              <h2 id="location-heading">{{ locationName }}</h2>
              <span class="location-tag">{{ game.location === 'Village' ? 'Safe haven' : game.enemy ? 'Encounter' : 'Exploring' }}</span>
            </div>
            <section v-if="inRuin && !activeEnemy && expedition?.ruin" class="ruin-scene" aria-labelledby="ruin-heading">
              <div class="ruin-header">
                <div class="ruin-icon"><PixelSprite name="rock" /></div>
                <div>
                  <p class="ruin-kicker">{{ expedition.ruin.layout }} · Room {{ expedition.ruin.visited.length }}/5</p>
                  <h3 id="ruin-heading" ref="ruinHeading" tabindex="-1">{{ expedition.ruin.room.name }}</h3>
                </div>
              </div>
              <p>{{ expedition.ruin.room.text }}</p>
              <ol class="ruin-path" aria-label="Rooms visited in this expedition">
                <li v-for="(name, index) in expedition.ruin.visited" :key="name" :aria-current="index === expedition.ruin.visited.length - 1 ? 'step' : undefined">{{ name }}</li>
              </ol>
              <p v-if="expedition.status === 'complete'" class="ruin-complete">Guardian defeated! Claim {{ expedition.reward }} gold to return to Oakwood.</p>
              <p v-else-if="!expedition.ruin.cleared" class="muted">Defeat {{ availableEnemy?.name }} before entering the next room.</p>
              <div v-if="expedition.ruin.choices.length" class="ruin-options">
                <button v-for="choice in expedition.ruin.choices" :key="choice.id" class="secondary" @click="ruinMove(choice.id)">
                  <span v-if="choice.enemy" class="choice-sprite"><PixelSprite :name="choice.enemy" /></span>
                  <span><strong>{{ choice.name }}</strong>
                    <small v-if="choice.enemy">{{ enemyName(choice.enemy) }} · {{ enemyHealth(choice.enemy) }} HP</small>
                    <small v-if="choice.id === 'safe'">Safer route · 90 gold reward</small>
                    <small v-else-if="choice.id === 'risk'">Riskier route · 125 gold reward</small>
                    <small v-else-if="!choice.enemy">Lore room · no encounter</small>
                  </span>
                </button>
              </div>
              <p class="muted">Potions allowed. Rest or flee before the guardian is defeated and you forfeit the run.</p>
              <div class="actions">
                <button v-if="canExplore" @click="act('explore')">Encounter {{ availableEnemy.name }}</button>
                <button v-if="expedition.status === 'complete'" :disabled="game.gold > Number.MAX_SAFE_INTEGER - expedition.reward" @click="expeditionAction('claim')">Claim {{ expedition.reward }} gold</button>
                <button class="secondary" @click="expeditionAction('abandon')">Abandon run</button>
              </div>
            </section>
            <p v-if="!inRuin || activeEnemy" class="scene-status" role="status">{{ sceneStatus }}</p>
            <div v-if="activeEnemy && game.hp" class="battle-scene">
              <div class="combatant hero-combatant">
                <div :key="combatAnimationKey" class="combatant-sprite" :class="{ 'combat-guard': preferences.motion && lastCombatAction === 'defend', 'combat-heal': preferences.motion && lastCombatAction === 'potion' }"><PixelSprite :name="heroSprite" /></div>
                <strong>{{ game.hero?.name || 'Hero' }}</strong>
                <span>{{ game.hp }}/{{ maximumHealth }} HP</span>
                <progress :value="game.hp" :max="maximumHealth" aria-label="Hero health"></progress>
              </div>
              <div class="combatant enemy-combatant">
                <div :key="combatAnimationKey" class="combatant-sprite" :class="{ 'combat-pulse': preferences.motion && lastCombatAction === 'attack' }"><PixelSprite :name="activeEnemy.id" /></div>
                <strong>{{ activeEnemy.name }}</strong>
                <span>{{ game.enemy }}/{{ activeEnemy.maxHp }} HP</span>
                <progress :value="game.enemy" :max="activeEnemy.maxHp" :aria-label="activeEnemy.name + ' health'"></progress>
              </div>
            </div>
            <div v-if="combatIntent" class="intent-preview" role="status">
              <strong>{{ combatIntent.label }}</strong>
              <p v-if="combatIntent.counter">Counter ready: +2 damage if your next combat action is Attack; another action loses the bonus.</p>
            </div>
            <p v-if="activeEnemy?.rageDamage" class="boss-warning" role="status">{{ bossEnraged ? 'Phase 2 · Enraged! Retaliation damage increased by ' + activeEnemy.rageDamage + '.' : bossGuarded ? 'Phase 1 · Guarded: reduces incoming damage by ' + activeEnemy.guard + '. Enrages at half health.' : 'Boss: enrages at half health. Prepare armour and potions.' }}</p>
            <p v-if="activeEnemy && game.hp" class="muted">
              Victory rewards: {{ activeEnemy.rewards.gold }} gold · {{ activeEnemy.rewards.xp }} XP<span v-for="(quantity, item) in activeEnemy.rewards.loot" :key="item"> · {{ quantity }} {{ itemDefinitions[item].name.toLowerCase() }}</span>
            </p>
            <div class="actions">
              <button v-if="canEnterForest" :class="{ secondary: !!guidance?.marker?.name }" @click="act('enterForest')">Enter Whispering Forest</button>
              <button v-if="canExplore && !inRuin" @click="act('explore')">Encounter {{ availableEnemy.name }}</button>
              <button ref="attackButton" v-if="combatIntent" class="combat-choice" :class="{ 'finishing-blow': combatIntent.attack === game.enemy }" @click="act('attack')">
                <span>Attack {{ activeEnemy.name }}</span>
                <small>{{ combatIntent.attack }} damage · <template v-if="combatIntent.attack === game.enemy">Finishing blow, no retaliation</template><template v-else>Take {{ combatIntent.damage }} damage<template v-if="combatIntent.damage >= game.hp"> · Lethal</template></template></small>
              </button>
              <button v-if="combatIntent" class="secondary combat-choice" @click="act('defend')">
                <span>Defend</span>
                <small>Take {{ combatIntent.defend }} damage<template v-if="combatIntent.defend >= game.hp"> · Lethal</template><template v-else-if="defendPreparesCounter"> · Prepare counter</template></small>
              </button>
              <button class="secondary" :class="{ 'combat-choice': !!combatIntent }" v-if="activeEnemy || canUsePotion" :disabled="!canUsePotion" @click="act('potion')">
                <span>Use healing potion ({{ game.inventory['healing-potion'] ?? 0 }})</span>
                <small v-if="combatIntent"><template v-if="game.hp === maximumHealth">already at full health</template><template v-else-if="!game.inventory['healing-potion']">none available</template><template v-else-if="combatIntent.potionHp <= game.hp">no net healing this turn</template><template v-else>+{{ combatIntent.potionHp - game.hp }} HP net ({{ combatIntent.potion }} damage)</template></small>
              </button>
              <button v-if="activeEnemy && game.hp" class="secondary" @click="act('flee')">Flee</button>
              <button v-if="canEnterCave" class="secondary" @click="act('enterCave')">Enter Goblin Cave</button>
              <button v-if="canEnterIronpeak" class="secondary" @click="act('enterIronpeak')">Enter Ironpeak Pass</button>
              <button v-if="canEnterCitadel" class="secondary" @click="act('enterCitadel')">Enter Dark Citadel</button>
              <button v-if="canLeave" class="secondary" @click="act('leave')">Return through gate</button>
              <button v-if="(!inRuin || expedition?.status === 'active') && (game.location !== 'Village' || game.hp < maximumHealth || game.position.x !== 0 || game.position.y !== 0)" class="secondary" @click="act('rest')">Return &amp; rest</button>
              <button v-for="npc in nearbyVillagers" :key="npc.id" :class="{ secondary: guidance?.marker?.name !== npc.name }" @click="talk(npc)">Talk to {{ npc.name }}</button>
              <button v-if="atInn" class="secondary" :disabled="!canHealAtInn" @click="act('healAtInn')">Heal · {{ innHealingCost }}g</button>
            </div>
            <div v-if="activeEnemy && events.length" class="combat-log" role="log" aria-label="Recent actions">
              <p v-for="event in events.slice(0, 3).reverse()" :key="event.id">{{ event.message }}</p>
            </div>
            <section v-if="currentClue" class="story-scene" aria-labelledby="story-title">
              <h3 id="story-title">{{ currentClue.name }}</h3>
              <template v-if="currentClue.id === 'lantern-shrine'">
                <p>{{ currentClue.text }}</p>
                <div class="actions">
                  <button v-for="(ending, id) in storyEndings" :key="id" class="secondary" @click="discoverStory(id)">{{ ending.label }}</button>
                </div>
              </template>
              <button v-else class="secondary" @click="discoverStory()">Investigate {{ currentClue.name.toLowerCase() }}</button>
            </section>
            <section v-if="conversation" class="villagers dialogue-scene" aria-labelledby="villagers-heading">
              <div class="dialogue-header">
                <span class="npc-portrait"><PixelSprite :name="talkingTo" /></span>
                <div><h3 id="villagers-heading" ref="conversationHeading" tabindex="-1">{{ conversation.name }}</h3>
                  <p role="status">{{ game.hero ? game.hero.name + ', ' : '' }}{{ conversation.greeting.slice(conversation.name.length + 2) }}</p></div>
                <button class="secondary" @click="closeConversation">Close</button>
              </div>
              <section class="dialogue" aria-label="Quest choices">
                <article v-for="topic in activeTopics" :key="topic.id" class="dialogue-topic" tabindex="-1" :aria-label="topic.title">
                  <h4>{{ topic.title }}</h4>
                  <p>{{ topic.message }}</p>
                  <div v-if="topic.choices.length" class="actions">
                    <button v-for="choice in topic.choices" :key="choice.action + ':' + choice.index"
                            class="secondary" :aria-label="choice.label + ': ' + topic.title"
                            @click="questAction(choice.action, topic.id, choice.index, $event)">{{ choice.label }}</button>
                  </div>
                </article>
                <details v-if="archivedTopics.length" class="quest-group">
                  <summary>Locked &amp; completed topics ({{ archivedTopics.length }})</summary>
                  <article v-for="topic in archivedTopics" :key="topic.id" class="dialogue-topic">
                    <h4>{{ topic.title }} · {{ topic.status }}</h4><p>{{ topic.message }}</p>
                  </article>
                </details>
              </section>
            </section>
            <section v-if="atMerchant" class="villagers shop" aria-labelledby="shop-heading">
              <h3 id="shop-heading" ref="shopHeading" tabindex="-1">Merchant Bram’s shop</h3>
              <p class="muted">{{ game.gold }} gold available. Trade one item at a time; unequip gear before selling your last copy.</p>
              <ul class="shop-list">
                <li v-for="[item, prices] in visibleMerchantPrices" :key="item">
                  <div><strong>{{ itemDefinitions[item].name }}</strong><small>{{ itemDefinitions[item].description }} · Owned: {{ game.inventory[item] ?? 0 }}</small></div>
                  <div class="trade-actions">
                    <button v-if="prices.buy" class="secondary" :disabled="!canTrade('buy', item)" :aria-label="'Buy ' + itemDefinitions[item].name + ' for ' + prices.buy + ' gold'" @click="tradeItem('buy', item, $event)">Buy · {{ prices.buy }}g</button>
                    <button class="secondary" :disabled="!canTrade('sell', item)" :aria-label="'Sell ' + itemDefinitions[item].name + ' for ' + prices.sell + ' gold'" @click="tradeItem('sell', item, $event)">Sell · {{ prices.sell }}g</button>
                  </div>
                </li>
              </ul>
              <details class="quest-group">
                <summary>Bram's workshop</summary>
                <ul class="shop-list">
                  <li v-for="(recipe, id) in recipes" :key="id">
                    <div><strong><span class="recipe-icon"><PixelSprite :name="id" /></span> {{ itemDefinitions[id].name }}</strong>
                      <small>{{ itemDefinitions[id].description }} · {{ gearComparison(id) }}</small>
                      <small v-for="(required, material) in recipe.materials" :key="material">{{ itemDefinitions[material].name }}: {{ game.inventory[material] ?? 0 }}/{{ required }}</small>
                      <small v-if="craftWarnings(id).length" class="boss-warning">Needed for quest delivery: {{ craftWarnings(id).join(', ') }}</small>
                      <small v-if="craftIssue(id)">{{ craftIssue(id) }}</small>
                    </div>
                    <button class="secondary" :disabled="!!craftIssue(id)" @click="craftItem(id, $event)">Craft · {{ recipe.gold }}g</button>
                  </li>
                </ul>
              </details>
              <p class="trade-status" role="status">{{ tradeMessage }}</p>
            </section>

          </div>
        </section>

        <p v-if="!activeEnemy" :key="events[0]?.id" class="recent-event" :class="{ 'victory-event': preferences.motion && events[0]?.kind === 'victory' }" role="status">{{ events[0]?.message || 'Your adventure begins.' }}</p>
        <details class="log-panel panel" aria-labelledby="log-heading">
          <summary id="log-heading">Adventure log</summary>
          <p class="muted">Recent actions · not saved</p>
          <div role="log" aria-label="Adventure events">
            <p v-if="!events.length" class="empty-log">Your journey and conversations will appear here.</p>
            <ul v-else class="events">
              <li v-for="event in events" :key="event.id">{{ event.message }}</li>
            </ul>
          </div>
        </details>
      </div>

      <aside class="side-panel">
        <section v-if="expeditionAvailable" class="kit expedition-board" aria-labelledby="expedition-heading">
          <h2 id="expedition-heading" ref="expeditionHeading" tabindex="-1">Expedition board</h2>
          <p class="muted">Optional repeatable challenges. Defeat or leaving an active battle ends every run; ordinary loot is retained. Rewards are claimed separately.</p>
          <div v-if="expedition" class="next-step" role="status">
            <strong>{{ expedition.name }} · {{ expedition.status }}</strong>
            <ul v-if="expedition.objectives.length" class="region-list"><li v-for="objective in expedition.objectives" :key="objective.name">{{ objective.name }} · {{ objective.progress }}/{{ objective.count }}</li></ul>
            <p v-if="expedition.ruin">{{ expedition.ruin.layout }} · {{ expedition.ruin.visited.length }}/5 rooms visited</p>
            <p>{{ expedition.turns }}<template v-if="expedition.turnLimit"> / {{ expedition.turnLimit }}</template> combat turns · {{ expedition.reward }} gold reward</p>
            <p v-if="expedition.reason">{{ expedition.reason }}</p>
          </div>
          <div class="actions" v-if="!inRuin && expedition && ['active', 'complete'].includes(expedition.status)">
            <button v-if="expedition.status === 'complete'" :disabled="!!game.enemy || game.gold > Number.MAX_SAFE_INTEGER - expedition.reward" @click="expeditionAction('claim')">Claim {{ expedition.reward }} gold</button>
            <button class="secondary" :disabled="!!game.enemy" @click="expeditionAction('abandon')">Abandon run</button>
          </div>
          <p v-if="!game.hp" class="muted" role="status">Return and rest before starting an expedition.</p>
          <details class="quest-group" :open="!expedition || !['active', 'complete'].includes(expedition.status)">
            <summary>Choose a challenge &amp; view records</summary>
            <article class="quest">
              <h3>{{ ruinTemplate.name }}</h3>
              <p class="muted">{{ ruinTemplate.description }} Reward: 90–125 gold.</p>
              <p v-if="game.expeditions?.records[ruinId]">Completed {{ game.expeditions.records[ruinId].completions }} times · Best: {{ game.expeditions.records[ruinId].bestTurns }} turns</p>
              <button class="secondary" :disabled="!canStartRuinChallenge" @click="expeditionAction('start', ruinId)">Enter ruins</button>
              <p v-if="!inRuin && game.location !== 'Village'" class="muted">Return to Oakwood to begin.</p>
            </article>
            <article v-for="(template, id) in expeditionTemplates" :key="id" class="quest">
              <h3>{{ template.name }}</h3>
              <p class="muted">{{ template.description }} Reward: {{ template.reward }} gold.</p>
              <p v-if="game.expeditions?.records[id]">Completed {{ game.expeditions.records[id].completions }} times · Best: {{ game.expeditions.records[id].bestTurns }} turns</p>
              <button class="secondary" :disabled="!canStartChallenge" @click="expeditionAction('start', id)">Start {{ template.name }}</button>
            </article>
          </details>
        </section>
        <section v-if="!inRuin" class="kit guide" aria-label="Journey guide">
          <div class="world-heading"><h2>Journey guide</h2><button ref="guideVisibility" class="secondary" @click="toggleGuide">{{ preferences.hideGuide ? 'Show' : 'Hide' }}</button></div>
          <template v-if="!preferences.hideGuide">
            <label class="tracking">Track quest
              <select :value="trackedQuest" @change="trackQuest($event.target.value)">
                <option value="">Suggested next step</option>
                <option v-for="[id, quest] in questGroups.active" :key="id" :value="id">{{ quest.title }}</option>
              </select>
            </label>
            <div v-if="guidance" class="next-step" role="status">
              <strong>{{ guidance.title }}</strong>
              <small v-if="guidance.target">{{ guidance.target }}</small>
              <small v-if="guidance.marker">Map marker: ({{ guidance.marker.x }}, {{ guidance.marker.y }})</small>
            </div>
            <p v-else>Explore freely or track an unfinished quest.</p>
            <details class="quest-group"><summary>World regions</summary>
              <ul class="region-list"><li v-for="region in world" :key="region.id">
                <strong>{{ region.name }}</strong> · {{ region.id === game.location ? 'Here' : region.unlocked ? 'Unlocked' : 'Locked' }}
                <small v-if="!region.unlocked">{{ region.hint }}</small>
              </li></ul>
            </details>
          </template>
        </section>
        <details class="kit panel" aria-labelledby="character-heading-summary">
          <summary id="character-heading-summary">Character · {{ styleName }}</summary>
          <h2>Character specialisation</h2>
          <p class="muted">At level 3, choose a style in Oakwood Village. Switch freely outside combat and active or unclaimed expeditions.</p>
          <p>Current: {{ playerAttack }} attack · {{ playerDefence }} defence · {{ potionAmount }} HP per potion</p>
          <p v-if="expeditionAvailable" class="muted">Mastery levels 11–15: +2 max HP and +1 attack each level; +1 defence at 12 and 14. Current mastery defence: +{{ masteryBonus }}.</p>
          <p v-if="!canSpecialise" class="muted">{{ game.level < 3 ? 'Unlocks at level 3.' : 'Return safely to Oakwood and finish or abandon your expedition to change style.' }}</p>
          <div class="style-options">
            <article v-for="(style, id) in heroStyles" :key="id">
              <strong>{{ style.name }}</strong><small>{{ style.description }}</small>
              <small>{{ styleStats(id) }}</small>
              <button class="secondary" :disabled="!canSpecialise || game.style === id" @click="specialise(id)">{{ game.style === id ? 'Selected' : 'Choose ' + style.name }}</button>
            </article>
            <button class="secondary" :disabled="!canSpecialise || !game.style" @click="specialise(null)">Use balanced style</button>
          </div>
          <p v-if="styleMessage" ref="styleStatus" tabindex="-1" role="status">{{ styleMessage }}</p>
        </details>
        <details class="kit panel" aria-labelledby="equipment-heading-summary">
          <summary id="equipment-heading-summary">Equipment</summary>
          <h2 id="equipment-heading">Equipment</h2>
          <p class="muted">Change equipment outside combat. Equipped items remain in your inventory.</p>
          <div class="equipment-slots">
            <label v-for="slot in equipmentSlots" :key="slot">
              <span>{{ slot }}</span>
              <select :value="game.equipment[slot] ?? ''" :disabled="!!game.enemy || !game.hp" @change="equip(slot, $event.target.value || null)">
                <option value="">Empty</option>
                <option v-for="id in gearOptions(slot)" :key="id" :value="id">{{ itemDefinitions[id].name }} · {{ gearComparison(id) }}</option>
              </select>
            </label>
          </div>
        </details>
        <details class="kit panel">
          <summary>Discoveries · {{ discoveredClues.length }}/{{ clues.length }}</summary>
          <h3>The lost lantern</h3>
          <p v-if="!discoveredClues.length">Look for the marked inscription near Oakwood’s well.</p>
          <article v-for="clue in discoveredClues" :key="clue.id" class="quest">
            <h3>{{ clue.name }}</h3><p>{{ clue.text }}</p>
          </article>
          <p v-if="game.story?.choice">{{ storyEndings[game.story.choice].text }}</p>
          <p v-else-if="nextStoryClue && discoveredClues.length">Next: {{ nextStoryClue.name }} · {{ regionNames[nextStoryClue.region] }}</p>
        </details>
        <details class="kit panel" aria-labelledby="quests-heading-summary">
          <summary id="quests-heading-summary">Quest journal</summary>
          <h2 id="quests-heading" ref="questHeading" tabindex="-1">Quests</h2>
          <p v-if="!questGroups.active.length" class="muted">No active or available quests. Check the groups below for your progress.</p>
          <article v-for="[id, quest] in questGroups.active" :key="id" class="quest" tabindex="-1" :aria-labelledby="'quest-title-' + id">
            <div class="world-heading"><h3 :id="'quest-title-' + id">{{ quest.title }}</h3><span class="location-tag">{{ questStatus(id) }}</span></div>
            <p class="muted">{{ quest.description }} Reward: {{ quest.rewardGold }} gold.</p>
            <button class="secondary track-quest" :aria-pressed="trackedQuest === id" :aria-label="(trackedQuest === id ? 'Stop tracking ' : 'Track ') + quest.title" @click="toggleTrackedQuest(id)">{{ trackedQuest === id ? 'Stop tracking' : 'Track quest' }}</button>
            <p v-if="!inRuin && trackedQuest === id && preferences.hideGuide" class="muted">Journey guide is hidden. <button class="secondary" @click="showTrackedGuide">Show guide</button></p>
            <ul class="quest-objectives">
              <li v-for="(objective, index) in quest.objectives" :key="index">
                <span>{{ objective.label }}</span><strong>{{ game.quests[id]?.progress[index] ?? 0 }}/{{ objective.quantity }}</strong>
                <button v-if="objective.type === 'deliver' && questStatus(id) === 'In progress' && (game.quests[id]?.progress[index] ?? 0) < objective.quantity" class="secondary" :disabled="!canDeliver(id, index)" :aria-label="objective.label + ': ' + quest.title" @click="questAction('deliver', id, index, $event)">Deliver</button>
              </li>
            </ul>
            <button v-if="questStatus(id) === 'Available'" class="secondary" :disabled="!canAccept(id)" :aria-label="'Accept ' + quest.title + ' near ' + npcName(quest.giver)" @click="questAction('accept', id, undefined, $event)">Accept near {{ npcName(quest.giver) }}</button>
            <button v-else-if="questStatus(id) === 'Complete'" class="secondary" :disabled="!canClaim(id)" :aria-label="'Claim ' + quest.title + ' near ' + npcName(quest.giver)" @click="questAction('claim', id, undefined, $event)">Claim near {{ npcName(quest.giver) }}</button>
          </article>
          <details v-if="questGroups.locked.length" class="quest-group">
            <summary>Locked quests ({{ questGroups.locked.length }})</summary>
            <article v-for="[id, quest] in questGroups.locked" :key="id" class="quest">
              <h3>{{ quest.title }}</h3>
              <p class="muted">{{ quest.description }} Reward: {{ quest.rewardGold }} gold.</p>
              <p class="muted">{{ quest.unlockHint }}</p>
            </article>
          </details>
          <details v-if="questGroups.claimed.length" class="quest-group">
            <summary>Claimed quests ({{ questGroups.claimed.length }})</summary>
            <ul class="claimed-quests">
              <li v-for="[id, quest] in questGroups.claimed" :key="id">{{ quest.title }} · {{ quest.rewardGold }} gold</li>
            </ul>
          </details>
        </details>
        <details class="kit panel" aria-labelledby="kit-heading-summary">
          <summary id="kit-heading-summary">Inventory</summary>
          <h2 id="kit-heading">Inventory</h2>
          <ul class="items">
            <li v-for="(quantity, item) in game.inventory" :key="item">
              <div><span>{{ itemDefinitions[item].name }}</span><small>{{ itemDefinitions[item].type }}<template v-if="equipmentSlots.some(slot => game.equipment[slot] === item)"> · Equipped</template> · {{ itemDefinitions[item].description }}</small></div><strong>×{{ quantity }}</strong>
            </li>
          </ul>
          <p class="muted">Use healing potions when injured to restore up to {{ potionAmount }} HP, in or out of combat. During combat, enemy damage is included in the healing preview; a potion can only be used if it improves your health.</p>
        </details>
        <details class="kit panel" aria-labelledby="progress-heading-summary">
          <summary id="progress-heading-summary">Achievements</summary>
          <h2 id="progress-heading">Achievements</h2>
          <p class="muted">Battles won: {{ game.statistics.victories }} · Defeats: {{ game.statistics.defeats }} · Tiles walked: {{ game.statistics.steps }}</p>
          <ul class="achievement-list">
            <li v-for="achievement in achievements" :key="achievement.title">
              <div><strong>{{ achievement.title }}</strong><small>{{ achievement.detail }}</small></div>
              <span class="location-tag">{{ achievement.unlocked ? 'Earned' : 'Locked' }}</span>
            </li>
          </ul>
        </details>
      </aside>
    </div>

    <details class="settings panel"><summary>Settings &amp; saves</summary>
    <section class="save-panel" aria-labelledby="preferences-heading">
      <h2 id="preferences-heading">Game preferences</h2>
      <div class="preference-controls">
        <label><input type="checkbox" v-model="preferences.sound" @change="persistPreferences"> Combat sound effects</label>
        <label><input type="checkbox" v-model="preferences.motion" @change="persistPreferences"> Combat animations (respects reduced motion)</label>
      </div>
      <p v-if="preferenceMessage" class="file-message" role="status">{{ preferenceMessage }}</p>
    </section>
    <section class="save-panel" aria-labelledby="save-heading">
      <div>
        <h2 id="save-heading">Save management</h2>
        <p class="muted">Download a backup of your current progress or restore a previous save. Export before importing or resetting.</p>
      </div>
      <div class="save-actions">
        <button class="secondary" @click="downloadSave">Download backup</button>
        <button class="secondary" @click="$refs.saveFile.click()">Import backup</button>
        <input ref="saveFile" type="file" accept=".json,application/json" hidden @change="importSave">
        <button class="reset secondary" @click="reset">Reset adventure</button>
      </div>
      <p v-if="fileMessage" class="file-message" role="status">{{ fileMessage }}</p>
    </section>
    </details>
  </div>
</template>

<script>
import { clues, storyEndings, nextClue, atClue } from '../story.js'
import { gameState } from '../gameState.js'
import { avatars, decodeHero, heroStyles, canChangeStyle } from '../hero.js'
import rules, { campaignLevelCap, levelLimit, masteryDefence, maxHp, attackDamage, defence, xpThreshold, innHealingCost, combatPreview, potionHealing } from '../game.js'
import { enemyById, enraged, guarded } from '../enemies.js'
import { intentFor } from '../tactics.js'
import { itemDefinitions, equipmentSlots, validEquipmentChoice } from '../items.js'
import VillageMap from '../components/VillageMap.vue'
import PixelSprite from '../components/PixelSprite.vue'
import { questGuidance, worldRegions, objectiveRoute, travelRoute } from '../guidance.js'
import { expeditionUnlocked, expeditionTemplates, expeditionDetails, canStartExpedition, canStartRuin } from '../expeditions.js'
import { ruinId, ruinTemplate } from '../ruins.js'
import { achievements } from '../progress.js'
import { readPreferences, savePreferences, playCombatSound } from '../preferences.js'
import { villageNpcs, canTalkToNpc, villageInn, regionNames, atCaveEntrance, atIronpeakEntrance, atCitadelEntrance, movementDirection, onwardGate } from '../villageMap.js'
import { recipes, craftIssue, craftWarnings } from '../crafting.js'
import { merchantListings, canVisitMerchant, tradeTotal } from '../merchant.js'
import { questJournalGroups, questStatus, canAcceptQuest, canDeliverQuest, canClaimQuest, npcConversation, caveUnlocked, caveUnlockHint, bossDefeated, caveQuestId, ironpeakUnlocked, ironpeakUnlockHint, citadelUnlocked, citadelUnlockHint, finalBossDefeated, finalQuestId } from '../quests.js'

export default {
  name: 'home',
  components: { VillageMap, PixelSprite },
  data() {
    return { campaignLevelCap, ruinId, ruinTemplate, avatars, heroStyles, heroName: '', heroAvatar: 'male', editingHero: false, skippedHero: false, heroMessage: '', styleMessage: '', clues, storyEndings, expeditionTemplates, recipes, regionNames, finalQuestId, showCompletion: true, preferences: readPreferences(), preferenceMessage: '', combatAnimationKey: 0, lastCombatAction: '', session: gameState.state, events: [], nextEventId: 0, fileMessage: '', movementStatus: '', destination: null, walking: false, walkTimer: null, talkingTo: null, villagers: villageNpcs, itemDefinitions, equipmentSlots, tradeMessage: '', villageInn, innHealingCost }
  },
  beforeUnmount() { this.stopWalk() },
  watch: {
    'session.saveWarning'(warning) {
      if (warning && this.walking) {
        this.stopWalk()
        this.movementStatus = 'Walk stopped because progress could not be saved. Download a backup before reloading.'
      }
    }
  },
  computed: {
    game() { return this.session.game },
    inRuin() { return this.game.location === 'Ruin' },
    locationName() { return this.inRuin ? this.expedition?.ruin?.layout ?? 'Echoing ruins' : regionNames[this.game.location] },
    canStartRuinChallenge() { return canStartRuin(this.game) },
    masteryBonus() { return masteryDefence(this.game.level) },
    heroSprite() { return avatars[this.game.hero?.avatar] ?? avatars.male },
    styleName() { return heroStyles[this.game.style]?.name ?? 'Balanced' },
    canSpecialise() { return canChangeStyle(this.game) },
    potionAmount() { return potionHealing(this.game.style) },
    canStartChallenge() { return canStartExpedition(this.game) },
    expeditionAvailable() { return expeditionUnlocked(this.game) },
    expedition() { return expeditionDetails(this.game) },
    nearbyVillagers() { return this.villagers.filter(npc => this.canTalk(npc)) },
    guidance() { return this.inRuin || this.preferences.hideGuide ? null : questGuidance(this.game, this.trackedQuest) },
    travelPath() { return travelRoute(this.game, this.destination) },
    objectiveWalk() { return travelRoute(this.game, this.guidance?.marker) },
    routeHint() { return objectiveRoute(this.game, this.guidance) },
    trackedQuest() { return this.questGroups.active.some(([id]) => id === this.preferences.trackedQuest) ? this.preferences.trackedQuest : '' },
    world() { return worldRegions(this.game) },
    maximumHealth() { return maxHp(this.game.level) },
    playerAttack() { return attackDamage(this.game.level, this.game.equipment, this.game.style) },
    playerDefence() { return defence(this.game.equipment, this.game.style, this.game.level) },
    levelStartXp() { return xpThreshold(this.game.level) },
    nextLevelXp() { return this.game.level < levelLimit(this.game) ? xpThreshold(this.game.level + 1) : null },
    saveStatus() { return this.session.saveStatus },
    combatIntent() { return combatPreview(this.game) },
    defendPreparesCounter() { return intentFor(this.game) === 'heavy' && this.combatIntent?.defend < this.game.hp },
    activeEnemy() { return this.game.enemy ? enemyById(this.game.enemyId) : null },
    availableEnemy() { return rules.encounterAt(this.game) },
    caveUnlocked() { return caveUnlocked(this.game) },
    canEnterForest() { return rules.canEnterForest(this.game) },
    canEnterCave() { return rules.canEnterCave(this.game) },
    ironpeakUnlocked() { return ironpeakUnlocked(this.game) },
    canEnterIronpeak() { return rules.canEnterIronpeak(this.game) },
    citadelUnlocked() { return citadelUnlocked(this.game) },
    canEnterCitadel() { return rules.canEnterCitadel(this.game) },
    finalBossDefeated() { return finalBossDefeated(this.game) },
    bossGuarded() { return guarded(this.activeEnemy, this.game.enemy) },
    bossDefeated() { return bossDefeated(this.game) },
    bossEnraged() { return enraged(this.activeEnemy, this.game.enemy) },
    achievements() { return achievements(this.game) },
    sceneStatus() {
      if (!this.game.hp) return 'You were defeated. Return to the village to recover.'
      if (this.activeEnemy) return this.activeEnemy.name + ' approaches! Health: ' + this.game.enemy + '/' + this.activeEnemy.maxHp
      if (this.game.location === 'Village') return this.guidance?.marker?.name ? 'Follow the highlighted objective or explore freely.' : 'Enter the forest from the marked gate.'
      if (atCaveEntrance(this.game)) return this.caveUnlocked ? 'The cave is open. Enter when you are ready.' : caveUnlockHint
      if (atIronpeakEntrance(this.game)) return this.ironpeakUnlocked ? 'Ironpeak Pass is open. Prepare for powerful mountain creatures.' : ironpeakUnlockHint
      if (atCitadelEntrance(this.game)) return this.citadelUnlocked ? 'The Dark Citadel is open. Prepare for the regent.' : citadelUnlockHint
      if (this.game.location === 'Citadel' && this.finalBossDefeated && !this.availableEnemy) return 'The regent is defeated! You can continue exploring or return to Oakwood.'
      if (this.game.location === 'Cave' && this.bossDefeated && !this.availableEnemy) return questStatus(this.game, caveQuestId) === 'Claimed' ? 'The chieftain is defeated. The remaining cave creatures can still be encountered.' : 'The chieftain is defeated! Return to Elder Mira to claim your reward.'
      return this.availableEnemy ? 'Encounter site: ' + this.availableEnemy.name + (this.availableEnemy.recommendedLevel > this.game.level ? ' · Recommended level ' + this.availableEnemy.recommendedLevel + '.' : '.') + ' Start a battle or keep exploring.' : 'Walk to a marked enemy site to start a battle, or return through the gate.'
    },
    questGroups() { return questJournalGroups(this.game) },
    visibleMerchantPrices() { return merchantListings(this.game) },
    conversation() { return npcConversation(this.game, this.talkingTo) },
    activeTopics() { return this.conversation?.quests.filter(topic => !['Locked', 'Claimed'].includes(topic.status)).sort((a, b) => b.choices.length - a.choices.length) ?? [] },
    archivedTopics() { return this.conversation?.quests.filter(topic => ['Locked', 'Claimed'].includes(topic.status)) ?? [] },
    nextStoryClue() { return nextClue(this.game) },
    currentClue() { return atClue(this.game) },
    discoveredClues() { return clues.filter(clue => this.game.story?.clues.includes(clue.id)) },
    atInn() { return canTalkToNpc(this.game, villageInn) },
    canHealAtInn() { return rules.canHealAtInn(this.game) },
    atMerchant() { return canVisitMerchant(this.game) },
    canExplore() { return rules.canExplore(this.game) },
    canUsePotion() { return rules.canUsePotion(this.game) },
    canLeave() { return rules.canLeave(this.game) }
  },
  methods: {
    editHero() {
      this.heroName = this.game.hero?.name ?? ''
      this.heroAvatar = this.game.hero?.avatar ?? 'male'
      this.heroMessage = ''
      this.editingHero = true
      this.$nextTick(() => this.$refs.heroName?.focus())
    },
    cancelHero() {
      this.skippedHero = !this.game.hero
      this.editingHero = false
      this.heroMessage = ''
      this.$nextTick(() => this.$refs.editHero?.focus())
    },
    saveHero() {
      const hero = decodeHero({ name: this.heroName, avatar: this.heroAvatar })
      if (!hero) {
        this.heroMessage = 'Enter a name of 1–24 characters without control characters and select an avatar.'
        return
      }
      this.stopWalk()
      if (gameState.personalise(hero.name, hero.avatar)) this.record('Welcome, ' + hero.name + '!')
      this.editingHero = false
      this.heroMessage = ''
      this.$nextTick(() => this.focusPlayfield())
    },
    styleStats(id) {
      return attackDamage(this.game.level, this.game.equipment, id) + ' attack · ' + defence(this.game.equipment, id, this.game.level) + ' defence · ' + potionHealing(id) + ' HP per potion'
    },
    specialise(id) {
      this.stopWalk()
      if (!gameState.specialise(id)) return
      this.styleMessage = 'Style changed to ' + this.styleName + '.'
      this.record(this.styleMessage)
      this.$nextTick(() => this.$refs.styleStatus?.focus({ preventScroll: true }))
    },
    expeditionAction(action, id) {
      if (action === 'abandon' && !window.confirm('Abandon this run and forfeit its expedition reward?')) return
      this.stopWalk()
      const message = gameState.expeditionAction(action, id)
      this.record(message ?? this.saveStatus)
      if (message) {
        this.talkingTo = null
        this.$nextTick(() => (this.inRuin ? this.$refs.ruinHeading : this.$refs.expeditionHeading)?.focus())
      }
    },
    enemyName(id) { return enemyById(id)?.name },
    enemyHealth(id) { return enemyById(id)?.maxHp },
    ruinMove(id) {
      const message = gameState.ruinMove(id)
      this.record(message ?? this.saveStatus)
      if (message) this.$nextTick(() => this.$refs.ruinHeading?.focus())
    },
    focusPlayfield() {
      (this.activeEnemy ? this.$refs.attackButton : this.inRuin ? this.$refs.ruinHeading : this.$refs.movement)?.focus()
    },
    dismissGuide() {
      this.toggleGuide()
      this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
    },
    toggleGuide() { this.preferences.hideGuide = !this.preferences.hideGuide; this.persistPreferences() },
    showTrackedGuide() {
      if (this.preferences.hideGuide) this.toggleGuide()
      this.$nextTick(() => this.$refs.guideVisibility?.focus())
    },
    trackQuest(id) {
      if (id !== '' && !this.questGroups.active.some(([questId]) => questId === id)) return
      this.preferences.trackedQuest = id
      this.persistPreferences()
    },
    toggleTrackedQuest(id) { this.trackQuest(this.trackedQuest === id ? '' : id) },
    questStatus(id) { return questStatus(this.game, id) },
    npcName(id) { return this.villagers.find(npc => npc.id === id)?.name },
    canAccept(id) { return canAcceptQuest(this.game, id) },
    canDeliver(id, index) { return canDeliverQuest(this.game, id, index) },
    canClaim(id) { return canClaimQuest(this.game, id) },
    questAction(action, id, index, event) {
      const button = event?.currentTarget
      const article = button?.closest('article')
      const message = gameState.questAction(action, id, index)
      this.record(message)
      if (message && this.preferences.trackedQuest && questStatus(this.game, this.preferences.trackedQuest) === 'Claimed') this.trackQuest('')
      if (message && button) this.$nextTick(() => {
        if (!button.isConnected || button.disabled) {
          if (article?.isConnected) article.focus()
          else (this.$refs.conversationHeading ?? this.$refs.movement)?.focus()
        }
      })
    },
    canTrade(action, id) { return tradeTotal(this.game, action, id) !== null },
    tradeItem(action, id, event) {
      const button = event?.currentTarget
      this.tradeMessage = gameState.trade(action, id) ?? 'Trade unavailable.'
      this.record(this.tradeMessage)
      if (button) this.$nextTick(() => {
        if (!button.isConnected || button.disabled) this.$refs.shopHeading?.focus()
      })
    },
    craftIssue(id) { return craftIssue(this.game, id) },
    craftWarnings(id) { return craftWarnings(this.game, id) },
    gearComparison(id) {
      const item = itemDefinitions[id]
      const current = itemDefinitions[this.game.equipment[item.type.toLowerCase()]]
      const delta = stat => (item[stat] ?? 0) - (current?.[stat] ?? 0)
      const signed = n => n > 0 ? '+' + n : String(n)
      return 'vs equipped: ' + signed(delta('attack')) + ' attack, ' + signed(delta('defence')) + ' defence'
    },
    craftItem(id, event) {
      if (this.craftWarnings(id).length && !window.confirm('These materials may be needed for a quest. Craft anyway?')) return
      const button = event.currentTarget
      const message = gameState.craft(id)
      this.tradeMessage = message ?? gameState.state.saveStatus
      this.record(message)
      this.$nextTick(() => { if (button.disabled) this.$refs.shopHeading?.focus() })
    },
    gearOptions(slot) { return Object.keys(this.game.inventory).filter(id => validEquipmentChoice(this.game.inventory, slot, id)) },
    equip(slot, id) { this.record(gameState.equip(slot, id)) },
    canTalk(npc) { return canTalkToNpc(this.game, npc) },
    closeConversation() {
      this.talkingTo = null
      this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
    },
    discoverStory(choice) {
      this.stopWalk()
      const message = gameState.discover(choice)
      if (message) {
        this.record(message)
        this.movementStatus = message
        this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
      } else this.movementStatus = 'The discovery is unavailable or you cannot carry the reward.'
    },
    talk(npc) {
      if (this.destination) { this.stopWalk(); this.movementStatus = 'Route cancelled.' }
      const conversation = npcConversation(this.game, npc.id)
      if (!conversation) return
      this.talkingTo = npc.id
      this.record(conversation.greeting)
      this.$nextTick(() => this.$refs.conversationHeading?.focus())
    },
    previewObjective() {
      if (this.walking || this.session.saveWarning || !this.objectiveWalk?.length) return
      const marker = this.guidance.marker
      this.selectDestination({ ...marker, name: marker.name ?? 'Region gate' })
      this.$nextTick(() => this.$refs.map?.focusWalk())
    },
    selectDestination(marker) {
      this.stopWalk()
      if (!this.game.hp || this.game.enemy) return
      const path = travelRoute(this.game, marker)
      const gate = onwardGate(this.game.location, this)
      if (gate?.locked && marker.x === gate.x && marker.y === gate.y) {
        this.movementStatus = gate.name + ' entrance is locked.'
      } else if (!path) {
        this.movementStatus = 'That destination cannot be reached. Choose another tile.'
      } else if (!path.length) {
        this.movementStatus = 'Already at ' + marker.name + '.'
      } else {
        this.destination = marker
        this.movementStatus = 'Route to ' + marker.name + ' (' + marker.x + ', ' + marker.y + ') · ' + path.length + ' steps. Confirm to walk.'
      }
    },
    startWalk() {
      if (this.walking || !this.travelPath?.length) return
      if (this.session.saveWarning) {
        this.stopWalk()
        this.movementStatus = 'Automatic walking is paused until progress saves successfully. Move manually or retry saving.'
        return
      }
      this.walking = true
      this.talkingTo = null
      this.tradeMessage = ''
      this.fileMessage = ''
      this.movementStatus = 'Walking to ' + this.destination.name + '…'
      this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
      this.walkStep()
    },
    walkStep() {
      if (!this.walking) return
      const path = this.travelPath
      const step = path?.length ? gameState.travelStep(path[0].direction) : null
      if (!path || step === 'blocked') {
        this.stopWalk()
        this.movementStatus = 'Walk stopped. The destination is no longer reachable.'
        return
      }
      if (step === 'unsaved' || step === 'paused') {
        this.stopWalk()
        this.movementStatus = step === 'paused' ? 'Walk stopped. Retry saving before automatic walking.' : 'Walk stopped. The last step exists only in memory; download a backup before reloading.'
        return
      }
      if (!this.travelPath?.length) {
        const name = this.destination.name
        const arrived = this.travelPath !== null
        this.stopWalk()
        this.movementStatus = arrived ? 'Arrived at ' + name + '. Choose an available action or keep exploring.' : 'Walk stopped.'
        return
      }
      this.walkTimer = setTimeout(() => this.walkStep(), 150)
    },
    stopWalk() {
      clearTimeout(this.walkTimer)
      this.walkTimer = null
      this.walking = false
      this.destination = null
      if (this.$refs.movement?.contains(document.activeElement) && document.activeElement.closest('.travel-actions')) {
        this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
      }
    },
    cancelWalk() {
      this.stopWalk()
      this.movementStatus = 'Route cancelled. Move freely or choose another destination.'
      this.$nextTick(() => this.$refs.movement?.focus({ preventScroll: true }))
    },
    move(direction) {
      this.stopWalk()
      this.tradeMessage = ''
      this.fileMessage = ''
      if (gameState.move(direction)) {
        this.talkingTo = null
        const { x, y } = this.game.position
        this.movementStatus = 'Moved ' + direction + ' to tile (' + x + ', ' + y + ').'
      } else {
        this.movementStatus = 'That way is blocked. Try another direction.'
      }
    },
    handleMovementKey(event) {
      if (event.key === 'Escape' && this.destination && event.target.tagName !== 'SELECT') {
        event.preventDefault()
        this.cancelWalk()
        return
      }
      if (!this.game.hp || this.game.enemy || (event.target !== event.currentTarget && !event.target.closest('.movement-controls button'))) return
      const direction = movementDirection(event)
      if (!direction) return
      event.preventDefault()
      this.move(direction)
    },
    record(message, kind = '') {
      if (!message) return
      this.events.unshift({ id: this.nextEventId++, message, kind })
      if (this.events.length > 10) this.events.pop()
    },
    persistPreferences() {
      this.preferenceMessage = savePreferences(this.preferences) ? '' : 'Preferences could not be saved on this device.'
    },
    continueAdventure() {
      this.showCompletion = false
      this.$nextTick(() => this.focusPlayfield())
    },
    act(action) {
      if (this.destination) { this.stopWalk(); this.movementStatus = 'Route cancelled.' }
      const completed = this.finalBossDefeated
      const inCombat = !!this.game.enemy
      const message = gameState.act(action, warning => window.confirm(warning))
      if (!message) return
      this.tradeMessage = ''
      this.talkingTo = null
      this.movementStatus = ''
      this.fileMessage = ''
      this.record(message, inCombat && action === 'attack' && !this.game.enemy && this.game.location !== 'Village' ? 'victory' : '')
      if (!completed && this.finalBossDefeated) {
        this.showCompletion = true
        this.$nextTick(() => this.$refs.completion?.focus())
      } else if (message && action === 'explore' && this.game.enemy) {
        this.combatAnimationKey = 0
        this.lastCombatAction = ''
        this.$nextTick(() => this.$refs.attackButton?.focus())
      } else if (message && ((inCombat && !this.game.enemy) || (action === 'potion' && !this.canUsePotion) || action === 'healAtInn' || ['enterForest', 'enterCave', 'enterIronpeak', 'enterCitadel', 'leave', 'rest'].includes(action))) {
        this.$nextTick(() => this.focusPlayfield())
      }
      if (message && inCombat && ['attack', 'defend', 'potion'].includes(action)) {
        this.lastCombatAction = action
        this.combatAnimationKey++
        if (this.preferences.sound) playCombatSound(action === 'attack' && !this.game.enemy && this.game.location !== 'Village')
      }
    },
    retrySave() {
      if (gameState.retrySave()) {
        this.fileMessage = ''
        this.movementStatus = 'Progress saved. Automatic walking is available again.'
        this.$nextTick(() => this.focusPlayfield())
      } else this.fileMessage = gameState.state.saveStatus
    },
    downloadSave() {
      this.fileMessage = ''
      try {
        const url = URL.createObjectURL(new Blob([gameState.exportSave()], { type: 'application/json' }))
        const link = document.createElement('a')
        link.href = url
        link.download = `oakwood-chronicles-save-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}Z.json`
        document.body.appendChild(link)
        try {
          link.click()
          this.fileMessage = 'Backup download requested.'
        } finally {
          link.remove()
          window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        }
      } catch (_) {
        this.fileMessage = 'Could not download the backup. Please try again.'
      }
    },
    async importSave(event) {
      const file = event.target.files[0]
      event.target.value = ''
      if (!file) return
      this.stopWalk()
      this.movementStatus = ''
      this.fileMessage = ''
      if (file.size > 1024 * 1024) {
        this.fileMessage = 'Choose a save file no larger than 1 MiB.'
        return
      }
      try {
        if (gameState.importSave(await file.text(), () => window.confirm('Replace your current adventure with this backup?'))) {
          this.talkingTo = null
          this.tradeMessage = ''
          this.movementStatus = ''
          this.editingHero = false
          this.skippedHero = false
          this.heroName = ''
          this.heroAvatar = 'male'
          this.heroMessage = ''
          this.styleMessage = ''
          this.events = []
          this.showCompletion = true
          this.trackQuest('')
          this.record('Adventure restored from a backup.')
          this.$nextTick(() => this.focusPlayfield())
        }
        this.fileMessage = gameState.state.saveStatus
      } catch (_) {
        this.fileMessage = 'Could not read that file. Choose a readable JSON save.'
      }
    },
    reset() {
      if (window.confirm('Reset all adventure progress?')) {
        this.stopWalk()
        this.movementStatus = ''
        this.fileMessage = ''
        if (!gameState.reset()) {
          this.fileMessage = gameState.state.saveStatus
          return
        }
        this.talkingTo = null
        this.tradeMessage = ''
        this.movementStatus = ''
        this.editingHero = false
        this.skippedHero = false
        this.heroName = ''
        this.heroAvatar = 'male'
        this.heroMessage = ''
        this.styleMessage = ''
        this.showCompletion = true
        this.trackQuest('')
        this.events = []
        this.record('Adventure reset. A new journey begins.')
      }
    }
  }
}
</script>

<style scoped>
.adventure { --panel: #1a2923; --border: #34483e; --muted: #b0c1b5; }
.page-heading { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
h1, h2 { margin: 0; font-family: Georgia, serif; line-height: 1.15; }
h1 { font-size: clamp(2rem, 5vw, 2.75rem); }
h2 { font-size: clamp(1.25rem, 3vw, 1.55rem); }
.page-heading p { margin: 8px 0 0; color: var(--muted); }
.save-status { max-width: 280px; font-size: .85rem; }
.completion { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; padding: 20px; margin-bottom: 22px; border: 2px solid #e9d39d; border-radius: 14px; background: #342c42; color: #f6e6c1; }
.completion-sprite { width: 80px; height: 80px; flex: 0 0 auto; }
.completion > div { flex: 1 1 240px; }
.completion:focus { outline: 2px solid #f6e6c1; outline-offset: 3px; }
.stats { display: grid; grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 22px; }
.stat { min-width: 0; padding: 16px 20px; background: var(--panel); border: 1px solid var(--border); border-radius: 12px; }
.stat span { display: block; color: var(--muted); font-size: .8rem; font-weight: 650; text-transform: uppercase; letter-spacing: .06em; }
.stat strong { display: block; font-size: clamp(1.5rem, 4vw, 2.1rem); line-height: 1.25; margin-top: 4px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.stat small { font-size: .9rem; color: var(--muted); font-weight: 500; }
.gold { color: #e9d39d; }
progress { display: block; width: 100%; height: 10px; margin-top: 12px; border: 0; background: #38473d; border-radius: 8px; accent-color: #a5c77f; }
progress::-webkit-progress-bar { background: #38473d; border-radius: 8px; }
progress::-webkit-progress-value { background: #a5c77f; border-radius: 8px; }
progress::-moz-progress-bar { background: #a5c77f; border-radius: 8px; }
.dashboard { display: grid; grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.world, .log-panel, .kit, .save-panel { min-width: 0; border: 1px solid var(--border); border-radius: 14px; background: var(--panel); }
.world { overflow: hidden; }
.world-column { display: grid; gap: 16px; min-width: 0; }
.movement-area:focus-visible { outline: 2px solid #e9d39d; outline-offset: -3px; }
.movement-help { margin: 12px 14px 8px; color: var(--muted); font-size: .85rem; }
.movement-controls { display: grid; grid-template-columns: repeat(3, minmax(48px, 1fr)); grid-template-areas: ". up ." "left down right"; gap: 6px; max-width: 224px; margin-inline: auto; padding: 0 8px 4px; }
.movement-controls button { min-width: 48px; min-height: 48px; padding: 4px; font-size: 1.4rem; line-height: 1; touch-action: manipulation; }
.direction-up { grid-area: up; }
.direction-left { grid-area: left; }
.direction-down { grid-area: down; }
.direction-right { grid-area: right; }
.movement-status { min-height: 1.4em; margin: 0 14px 12px; color: #e9d39d; font-size: .85rem; }
.world-content, .log-panel, .kit { padding: 20px; }
.side-panel { display: grid; gap: 16px; min-width: 0; }
.items { list-style: none; margin: 12px 0; padding: 0; }
.items li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.items li div { min-width: 0; }
.items li small { display: block; color: var(--muted); font-size: .8rem; margin-top: 4px; }
.items li strong { color: #e9d39d; overflow-wrap: anywhere; max-width: 45%; }
.kit .muted { margin: 8px 0; }
.equipment-slots { display: grid; gap: 10px; margin-top: 12px; }
.equipment-slots label { display: grid; gap: 4px; color: var(--muted); font-size: .85rem; text-transform: capitalize; }
.equipment-slots select { min-height: 44px; min-width: 0; width: 100%; padding: 8px; background: #283c31; border: 1px solid #526b59; border-radius: 8px; color: #e4eee4; font: inherit; }
.equipment-slots select:disabled { opacity: .7; cursor: not-allowed; }
.world-heading { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
.location-tag { padding: 4px 10px; border-radius: 20px; border: 1px solid #506a53; color: #d4e4c3; background: #283d2e; font-size: .8rem; }
.scene-status { color: #d7e2d7; min-height: 3em; margin: 12px 0 18px; }
.villagers { margin: 0 0 18px; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: #15251e; }
.villagers h3 { margin: 0 0 6px; font-family: Georgia, serif; color: #e9d39d; }
.villagers .muted { margin: 0; }
.quest h3 { margin: 8px 0 0; font-size: 1rem; color: #e9d39d; }
.quest-group { margin-top: 12px; border-top: 1px solid var(--border); }
.quest-group summary { min-height: 44px; padding: 12px 0; color: #e9d39d; font-weight: 650; cursor: pointer; }
.claimed-quests { margin: 0; padding-left: 20px; color: var(--muted); font-size: .9rem; }
.quest-objectives { list-style: none; padding: 0; margin: 12px 0; }
.quest-objectives li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--border); font-size: .9rem; }
.quest-objectives li span { flex: 1 1 140px; }
.quest-objectives strong { color: #e9d39d; }
.quest-objectives button { flex-basis: 100%; }
.shop-list { list-style: none; margin: 8px 0 0; padding: 0; }
.shop-list li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.shop-list li > div:first-child { min-width: 0; flex: 1 1 190px; }
.shop-list small { display: block; margin-top: 4px; color: var(--muted); overflow-wrap: anywhere; }
.trade-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.trade-actions button { padding: 8px 10px; font-size: .85rem; }
.trade-status { margin: 8px 0 0; min-height: 1.3em; color: #e9d39d; overflow-wrap: anywhere; }
.villager-list { list-style: none; margin: 8px 0 0; padding: 0; }
.villager-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; }
.villager-list li + li { border-top: 1px solid var(--border); }
.villager-list li div { min-width: 0; }
.villager-list span.muted { display: block; font-size: .8rem; margin-top: 3px; }
.dialogue { margin: 6px 0 0; padding: 12px; background: #283d2e; border-left: 3px solid #e9d39d; color: #f2f4e9; font-size: .9rem; overflow-wrap: anywhere; }
.dialogue p { margin: 0 0 10px; }
.dialogue > p:last-child, .dialogue-topic p:last-child { margin-bottom: 0; }
.dialogue-topic { padding-top: 10px; margin-top: 10px; border-top: 1px solid #526b59; }
.dialogue-topic h4 { margin: 0 0 6px; color: #e9d39d; font-size: .95rem; }
.battle-scene { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 10px 0; padding: 14px; border: 1px solid #93765f; border-radius: 10px; background: radial-gradient(ellipse at 50% 85%, #645448 0%, #28392f 45%, #1b2726 80%); }
.combatant { display: grid; justify-items: center; align-content: start; gap: 4px; min-width: 0; text-align: center; overflow-wrap: anywhere; }
.combatant-sprite { width: min(100%, 112px); aspect-ratio: 1; filter: drop-shadow(0 6px 2px #0e1819a0); }
.combatant span { font-size: .85rem; }
.combatant progress { margin: 0; height: 10px; }
.combat-log { margin-top: 12px; padding: 8px 12px; border-left: 3px solid #b6a27a; background: #263329; font-size: .85rem; overflow-wrap: anywhere; }
.combat-log p { margin: 4px 0; }
.combat-log p:not(:last-child) { color: var(--muted); }
.boss-warning { color: #ffd4ab; font-weight: 600; }
.combat-pulse { animation: combat-pulse .22s ease-out; }
@keyframes combat-pulse { 0% { transform: translateX(-3px); opacity: .7; } 100% { transform: none; opacity: 1; } }
.combat-guard { animation: combat-guard .25s ease-out; }
.combat-heal { animation: combat-heal .25s ease-out; }
@keyframes combat-guard { from { transform: scale(.90); filter: brightness(1.5); } to { transform: none; } }
@keyframes combat-heal { from { filter: brightness(1.8) drop-shadow(0 0 8px #aef2a1); } to { filter: none; } }
.victory-event { animation: victory-event .4s ease-out; }
@keyframes victory-event { from { background: #496347; } to { background: var(--panel); } }
@media (prefers-reduced-motion: reduce) { .combat-pulse, .combat-guard, .combat-heal, .victory-event { animation: none; } }
.achievement-list { list-style: none; padding: 0; margin: 0; }
.achievement-list li { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--border); }
.achievement-list small { display: block; color: var(--muted); }
.preference-controls { display: grid; gap: 8px; }
.preference-controls label { min-height: 44px; display: flex; align-items: center; gap: 10px; cursor: pointer; }
.preference-controls input { width: 22px; height: 22px; accent-color: #dce9b6; }
.enemy-combatant progress { margin: 0; accent-color: #e4a28d; }
.enemy-combatant progress::-webkit-progress-value { background: #e4a28d; }
.enemy-combatant progress::-moz-progress-bar { background: #e4a28d; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
button { min-height: 44px; padding: 11px 15px; border: 1px solid transparent; border-radius: 8px; background: #dce9b6; color: #14221a; font: inherit; font-weight: 700; cursor: pointer; }
button:hover:not(:disabled) { background: #f0f4ce; }
button:disabled { background: #293c32; color: #a2b2a4; border-color: #3f5547; cursor: not-allowed; }
.secondary { background: #283c31; border-color: #526b59; color: #e4eee4; }
.secondary:hover:not(:disabled) { background: #3d5545; }
.log-panel h2 { margin-bottom: 6px; }
.muted, .empty-log { color: var(--muted); font-size: .9rem; }
.muted { margin: 0 0 16px; }
.empty-log { padding: 14px; border: 1px dashed var(--border); border-radius: 8px; margin: 0; }
.events { list-style: none; padding: 0; margin: 0; }
.events li { padding: 11px 0 11px 12px; border-left: 2px solid #68875e; color: #d7e2d7; font-size: .9rem; overflow-wrap: anywhere; }
.events li + li { border-top: 1px solid var(--border); }
.events li:first-child { border-left-color: #e9d39d; color: #f2f4e9; }
.save-panel { margin-top: 20px; padding: 20px; display: grid; gap: 14px; }
.save-panel .muted { margin: 8px 0 0; }
.save-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.reset { border-color: #b97869; color: #ffcdc1; }
.file-message { margin: 0; color: var(--muted); font-size: .9rem; }
@media (max-width: 760px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dashboard { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 480px) {
  .stats { gap: 8px; }
  .stat, .world-content, .log-panel, .kit { padding: 14px; }
  .actions { display: grid; grid-template-columns: minmax(0, 1fr); }
  .save-panel { padding: 14px; }
  .save-actions { display: grid; grid-template-columns: minmax(0, 1fr); }
}
/* Map-first layout: keep the playfield and live actions together. */
.page-heading { margin-bottom: 10px; align-items: center; }
.page-heading h1 { font-size: clamp(1.4rem, 3vw, 2rem); }
.page-heading p { margin: 0; }
.stats { margin-bottom: 14px; gap: 8px; }
.stat { padding: 8px 12px; border-radius: 9px; }
.stat strong { font-size: 1.15rem; margin: 0; line-height: 1.3; }
.stat span { font-size: .72rem; }
.stat small { font-size: .75rem; }
.stat progress { margin-top: 4px; height: 6px; }
.dashboard { grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); }
.world-column, .side-panel { gap: 10px; }
.world-content { padding: 10px 14px 14px; }
.world-content > .world-heading { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.world-content .scene-status { margin: 0 0 8px; min-height: 0; font-size: .9rem; }
.map-objective { margin: 0; padding: 6px 10px; background: #263c2f; color: #f7e5ab; font-size: .85rem; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.guide-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.guide-actions button { padding: 6px 10px; font-size: .8rem; }
.track-quest[aria-pressed="true"] { border-color: #e9d39d; color: #ffe5aa; }
.map-objective > span { flex: 1 1 170px; min-width: 0; overflow-wrap: anywhere; }
.map-objective strong { display: block; color: #dce9b6; }
.guide-dismiss { flex-shrink: 0; padding: 6px 10px; font-size: .8rem; }
.movement-controls button.suggested { border-color: #f5d784; background: #46533b; color: #fff0b0; }
.world :deep(.tile-grid) { max-width: 500px; }
.movement-help { margin: 6px 14px; }
.movement-controls { padding-bottom: 4px; }
.movement-status { margin-bottom: 4px; font-size: .78rem; }
.movement-status:empty { display: none; }
.panel { padding: 12px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--panel); }
.panel > summary { font-weight: 700; color: #e9d39d; cursor: pointer; min-height: 44px; padding-block: 10px; }
.panel[open] > summary { border-bottom: 1px solid var(--border); margin-bottom: 12px; }
.panel > h2 { font-size: 1.1rem; }
.settings { margin-top: 12px; }
.recent-event { padding: 10px 14px; background: var(--panel); border-left: 3px solid #e9d39d; margin: 0; font-size: .9rem; overflow-wrap: anywhere; }
.guide { padding: 14px; }
.guide h2 { font-size: 1.3rem; }
.tracking { display: grid; gap: 4px; margin: 10px 0; color: var(--muted); font-size: .85rem; }
.tracking select { min-width: 0; width: 100%; min-height: 44px; font: inherit; color: #e4eee4; background: #263b30; border: 1px solid #526b59; border-radius: 8px; padding: 6px; }
.next-step { padding: 10px; border-left: 3px solid #e9d39d; background: #243b2e; overflow-wrap: anywhere; }
.next-step p { margin: 4px 0; }
.recipe-icon { display: inline-block; width: 26px; height: 26px; vertical-align: middle; margin-right: 4px; }
.next-step small, .region-list small { display: block; color: var(--muted); }
.region-list { list-style: none; padding: 0; margin: 0; }
.region-list li { padding: 6px 0; border-bottom: 1px solid var(--border); }
@media (max-width: 760px) {
  .dashboard { grid-template-columns: minmax(0, 1fr); }
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .world-column { min-width: 0; }
}
@media (max-width: 480px) {
  .stat { padding: 6px 8px; }
  .actions { display: flex; }
  .actions button { flex: 1 1 auto; }
  .movement-help { font-size: .78rem; }
  .guide-dismiss { padding-inline: 8px; }
}
.hero-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; min-width: 0; }
.hero-heading > div { min-width: 0; }
.hero-portrait { width: 46px; height: 46px; padding: 3px; background: #2e4839; border: 1px solid #82906c; border-radius: 8px; }
.hero-name { color: #e9d39d; font-size: .9rem; overflow-wrap: anywhere; }
.hero-setup { display: grid; gap: 10px; margin: 0 0 14px; padding: 16px; border: 1px solid #82906c; border-radius: 10px; background: #1a2923; }
.hero-setup input:not([type="radio"]) { min-width: 0; width: 100%; min-height: 44px; padding: 8px 10px; border: 1px solid #82906c; border-radius: 6px; background: #283c31; color: #f2f4e9; font: inherit; }
.hero-setup fieldset { padding: 8px; margin: 0; min-width: 0; border: 1px solid var(--border); border-radius: 6px; }
.avatar-options { display: flex; flex-wrap: wrap; gap: 8px; }
.avatar-options label { display: flex; gap: 6px; flex: 1 1 120px; align-items: center; padding: 8px; border: 1px solid #82906c; border-radius: 6px; cursor: pointer; }
.avatar-options label:has(input:checked) { background: #344b38; border-color: #dce9b6; }
.avatar-options input { accent-color: #dce9b6; }
.avatar-preview { width: 48px; height: 48px; }
.style-options { display: grid; gap: 10px; }
.style-options article { display: grid; gap: 5px; padding: 8px; border: 1px solid var(--border); border-radius: 6px; }
.style-options small { color: var(--muted); }
.intent-preview { padding: 10px 12px; margin-bottom: 10px; border-left: 3px solid #e9d39d; background: #2c352b; color: #f6e6b7; font-size: .85rem; }
.intent-preview p { margin: 3px 0; }
.combat-choice { display: grid; gap: 3px; text-align: left; flex: 1 1 155px; min-width: 0; overflow-wrap: anywhere; }
.combat-choice small { display: block; font-size: .78rem; font-weight: 500; line-height: 1.35; }
.combat-choice.finishing-blow { border: 2px solid #a2792c; }
.save-warning { padding: 10px 14px; background: #492c26; border-bottom: 2px solid #f0ae85; color: #fff0d9; overflow-wrap: anywhere; }
.save-warning p { margin: 0 0 6px; font-size: .85rem; }
.dialogue-scene, .story-scene { margin-top: 12px; border: 1px solid #657958; border-radius: 7px; padding: 10px; background: #23392e; overflow-wrap: anywhere; }
.dialogue-header { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; }
.dialogue-header > div { flex: 1 1 140px; min-width: 0; }
.dialogue-header p { margin: 4px 0; font-size: .9rem; }
.npc-portrait { width: 56px; height: 56px; padding: 4px; border: 2px solid #a9a57b; background: #14271f; flex-shrink: 0; }
.story-scene h3 { margin: 0 0 8px; color: #cde9d2; }
.story-scene p { margin: 6px 0; }
.ruin-scene { background: linear-gradient(155deg, #302e3a, #212c2c); border: 1px solid #8b829c; border-radius: 10px; padding: 14px; margin: 5px 0 12px; min-width: 0; overflow-wrap: anywhere; }
.ruin-header { display: flex; align-items: center; gap: 12px; }
.ruin-icon { flex: 0 0 48px; height: 48px; padding: 3px; border: 1px solid #8b829c; background: #1c2326; border-radius: 7px; }
.ruin-header h3 { color: #f4ddae; margin: 0; font-size: 1.2rem; }
.ruin-kicker { font-size: .8rem; color: #d2c8e0; margin: 0; }
.ruin-path { display: flex; flex-wrap: wrap; gap: 5px; list-style: none; padding: 0; margin: 12px 0; font-size: .76rem; }
.ruin-path li { background: #253633; border: 1px solid #596d66; padding: 4px 7px; border-radius: 5px; }
.ruin-path li[aria-current] { color: #ffe5aa; border-color: #d7b97b; }
.ruin-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr)); gap: 8px; margin: 12px 0; }
.ruin-options button { text-align: left; display: flex; gap: 8px; align-items: center; min-width: 0; }
.ruin-options button > span:last-child { min-width: 0; }
.ruin-options small { display: block; font-weight: 400; color: #dce7d8; margin-top: 3px; }
.choice-sprite { flex: 0 0 32px; height: 32px; }
.ruin-complete { color: #ffe5aa; font-weight: 700; }
</style>
