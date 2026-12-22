'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

// The school sits in one building and it does not move, so its place is a
// setting the admin office fills in once, not something each attendance session
// carries. Keys are stored one row each so more settings can join them later.
const KEYS = {
  name: 'building.name',
  latitude: 'building.latitude',
  longitude: 'building.longitude',
  radius: 'building.radius_meters'
};

const DEFAULT_RADIUS_METERS = 200;

function rows() {
  return new Map(db.prepare('SELECT key, value, updated_at FROM school_settings').all().map((row) => [row.key, row]));
}

function building() {
  const stored = rows();
  const latitude = stored.get(KEYS.latitude);
  const longitude = stored.get(KEYS.longitude);
  if (!latitude || !longitude) return null;
  const radius = stored.get(KEYS.radius);
  const name = stored.get(KEYS.name);
  return {
    name: name ? name.value : null,
    latitude: Number(latitude.value),
    longitude: Number(longitude.value),
    radius_meters: radius ? Number(radius.value) : DEFAULT_RADIUS_METERS,
    set_at: latitude.updated_at,
    set_by: latitude.updated_by || null
  };
}

// Check-in cannot be verified without the building, so say that plainly instead
// of refusing the teacher for no visible reason.
function requireBuilding() {
  const place = building();
  if (!place) {
    throw HttpError.conflict('مكان المبنى لسه متسجلش. مدير المدرسة يحدده من لوحة الإدارة مرة واحدة، وبعدها المدرسين يقدروا يسجلوا حضورهم.');
  }
  return place;
}

function saveBuilding(actor, payload) {
  validate.requireFields(payload, ['latitude', 'longitude']);
  const latitude = validate.decimal(payload.latitude, 'latitude', { min: -90, max: 90 });
  const longitude = validate.decimal(payload.longitude, 'longitude', { min: -180, max: 180 });
  const radius = validate.integer(payload.radius_meters, 'radius_meters', {
    min: 50,
    max: 5000,
    optional: true
  });
  const name = validate.text(payload.name, 'name', { max: 120, optional: true });

  const put = db.prepare(
    `INSERT INTO school_settings (key, value, updated_at, updated_by) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`
  );
  const run = db.transaction(() => {
    put.run(KEYS.latitude, String(latitude), actor.userId);
    put.run(KEYS.longitude, String(longitude), actor.userId);
    put.run(KEYS.radius, String(radius === undefined ? DEFAULT_RADIUS_METERS : radius), actor.userId);
    if (name) put.run(KEYS.name, name, actor.userId);
  });
  run();

  audit.record(actor.userId, 'settings.building', 'school_settings', null, { latitude, longitude, radius_meters: radius });
  return building();
}

module.exports = { DEFAULT_RADIUS_METERS, building, requireBuilding, saveBuilding };
