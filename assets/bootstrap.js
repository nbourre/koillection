import { startStimulusApp } from '@symfony/reprise/stimulus';
import { Controller } from '@hotwired/stimulus';

export const app = startStimulusApp();

// Public API for plugins, which ship prebuilt ES modules and can't import the core bundle.
// Plugin controllers must be prefixed with the plugin id, e.g. app.register('myplugin--something', ...).
window.Koillection = Object.freeze({ stimulus: app, Controller });
