from __future__ import annotations

import json
import logging
import pickle
import re
import zipfile
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np

try:
    from sentence_transformers import SentenceTransformer
except Exception:  # pragma: no cover - handled at runtime with a clear error
    SentenceTransformer = None

try:
    import faiss  # type: ignore
except Exception:  # pragma: no cover - optional on some platforms
    faiss = None


LOGGER = logging.getLogger(__name__)


@dataclass(frozen=True)
class KnowledgeItem:
    question: str
    answer: str
    raw: Dict[str, Any]


class VehicleSemanticAssistant:
    """MiniLM + semantic search assistant for vehicle workshop support."""

    RANKED_INTENTS: Sequence[Tuple[str, Sequence[str]]] = (
        (
            "issue_post_assistance",
            (
                "issue post",
                "post issue",
                "writing issue",
                "write issue",
                "what to write",
                "how to write",
                "posting issue",
                "summarize my problem",
                "turn this into a post",
                "quotation from mechanics",
                "nearby mechanics",
                "help me post",
            ),
        ),
        ("emergency_help", ("emergency", "urgent", "breakdown", "accident", "danger", "roadside")),
        ("brake_fluid_issue", ("brake fluid", "brake oil", "soft pedal", "spongy pedal")),
        ("brake_issue", ("brake", "pads", "pad", "rotor", "caliper", "stop", "safety")),
        ("suspension_issue", ("suspension", "shock", "bush", "bushing", "linkage", "bounce", "bouncing", "clunk", "vibration", "pulling")),
        ("starting_issue", ("starting issue", "start issue", "not starting", "won't start", "wont start", "crank", "cranking", "self", "starter", "ignition switch", "engine starting", "start nahi")),
        ("electrical_issue", ("battery", "alternator", "starter", "lights", "fuse", "wire", "wiring", "ecu", "electronics")),
        ("fuel_average", ("mileage", "fuel average", "fuel consumption", "km/l", "kmpl", "mpg")),
        ("gear_oil_issue", ("gear oil", "gearbox", "transmission oil", "hard shifting", "shifting")),
        ("leakage_issue", ("leak", "leakage", "dripping", "seeping", "fluid loss")),
        ("alignment_issue", ("alignment", "pulling", "crooked", "off center", "wheel alignment")),
        ("tyre_issue", ("tyre", "tire", "puncture", "flat", "balance", "wheel")),
        ("heater_issue", ("heater", "heating", "warm air", "cold air", "blower")),
        ("gasket_issue", ("gasket", "head gasket", "coolant mixing", "oil mixing", "white smoke")),
        ("cooling_issue", ("coolant", "radiator", "thermostat", "water pump", "fan", "overheat", "overheating", "heatup", "heat up", "temperature")),
        ("ac_issue", ("ac", "air conditioner", "cooling", "compressor", "refrigerant", "condenser")),
        ("engine_issue", ("engine", "knocking", "knock", "stall", "overheat", "smoke", "loss of power")),
        ("book_appointment", ("appointment", "book", "booking", "schedule", "slot", "service time")),
        ("ask_price", ("price", "cost", "charges", "quote", "quotation", "how much", "estimate", "rate")),
        ("maintenance_help", ("maintenance", "service", "oil change", "filter", "checkup", "tune up")),
        ("complaint", ("complaint", "complain", "bad service", "unhappy", "poor service", "problem with service")),
        ("workshop_location", ("location", "address", "where", "map", "near you")),
        ("diagnose_issue", ("what should i check", "what do i do now", "how to fix", "next step", "please help")),
    )

    VEHICLE_TERMS = (
        "car",
        "gari",
        "garri",
        "gaari",
        "vehicle",
        "workshop",
        "mechanic",
        "engine",
        "brake",
        "battery",
        "battery low",
        "low battery",
        "ac",
        "cooling",
        "coolant",
        "radiator",
        "suspension",
        "steering",
        "oil",
        "gear",
        "gearbox",
        "transmission",
        "clutch",
        "fuel",
        "starter",
        "alternator",
        "tyre",
        "tire",
        "wheel",
        "alignment",
        "heater",
        "gasket",
        "leak",
        "leakage",
        "wiring",
        "electronics",
        "ecu",
        "injector",
        "turbo",
        "knocking",
        "overheat",
        "bouncing",
        "bounce",
        "vibration",
        "noise",
        "clunk",
        "warning light",
        "warning",
        "check engine",
        "engine light",
        "battery warning",
        "oil light",
        "temperature light",
        "dashboard",
        "ecu",
    )

    VEHICLE_MODELS = (
        "mehran",
        "alto",
        "cultus",
        "wagonr",
        "wagon-r",
        "swift",
        "every",
        "bolan",
        "ravi",
        "civic",
        "civic reborn",
        "reborn",
        "civic rebirth",
        "rebirth",
        "honda x",
        "civic x",
        "city",
        "br-v",
        "brv",
        "n-wgn",
        "nwgn",
        "n-box",
        "nbox",
        "corolla",
        "gli",
        "xli",
        "altis",
        "grande",
        "revo",
        "prado",
        "fortuner",
        "land cruiser",
        "yaris",
        "prius",
        "aqua",
        "vezel",
        "fit",
        "grace",
        "n box",
        "h6",
        "haval",
        "mg",
        "hs",
        "zs",
        "changan",
        "honda",
        "toyota",
        "suzuki",
        "hyundai",
        "tucson",
        "elantra",
        "sonata",
        "kia",
        "sportage",
        "stonic",
        "picanto",
        "daihatsu",
        "faw",
        "vitz",
        "passo",
        "cuore",
        "jolion",
    )

    ROMAN_URDU_NORMALIZATION = {
        "gari": ("garri", "garii", "gaari", "car"),
        "engine": ("engien", "engne"),
        "brake": ("bake", "break", "brk"),
        "oil": ("oill", "ol"),
        "battery": ("batri", "batt"),
        "tire": ("tyre", "tiar"),
        "radiator": ("rediator", "redeator"),
        "petrol": ("patrol", "petral", "petro"),
        "wheel": ("weel",),
        "nahi": ("naahi", "nh", "na"),
        "hai": ("h", "ha"),
        "ho": ("h", "hu"),
        "par": ("pr", "per"),
        "issue": ("isue", "issuue"),
        "problem": ("prblm", "prob"),
        "kya": ("ka", "k"),
        "karein": ("kre", "kr", "keren"),
        "dite": ("det", "dete"),
        "laite": ("lte", "late"),
        "zyada": ("ziyada", "zyaa"),
    }

    GREETING_TOKENS = {
        "hi",
        "hello",
        "hey",
        "yar",
        "yaar",
        "bro",
        "bhai",
        "aoa",
        "assalam",
    }

    QUERY_FAMILIES = {
        "starting_issue": {"starting", "start", "crank", "cranking", "self", "won t start", "not starting", "start nahi", "starter", "ignition switch"},
        "cooling_issue": {
            "coolant",
            "radiator",
            "thermostat",
            "water pump",
            "fan",
            "heatup",
            "heat up",
            "overheat",
            "overheating",
            "temperature",
            "pani",
            "water",
        },
        "heater_issue": {"heater", "heating", "warm air", "cold air", "blower", "heat"},
        "brake_issue": {"brake", "brakes", "pedal", "fluid"},
        "engine_issue": {"engine", "knock", "knocking", "stall", "smoke", "power", "starting"},
        "electrical_issue": {"battery", "starter", "alternator", "lights", "fuse", "wire", "wiring", "ecu"},
        "ac_issue": {"ac", "air conditioner", "compressor", "refrigerant", "condenser"},
    }

    FAMILY_RESPONSE_HINTS = {
        "starting_issue": {"battery", "starter", "ignition", "relay", "fuel", "immobilizer", "cranking", "self"},
        "cooling_issue": {"coolant", "radiator", "thermostat", "water pump", "fan", "temperature", "engine overheating"},
        "heater_issue": {"heater", "heating", "warm air", "cold air", "blower"},
        "brake_issue": {"brake", "pedal", "fluid", "pads", "lines"},
        "engine_issue": {"engine", "knocking", "oil", "compression", "fuel", "smoke"},
        "electrical_issue": {"battery", "alternator", "starter", "wiring", "voltage"},
        "ac_issue": {"ac", "compressor", "refrigerant", "condenser", "cabin filter"},
    }

    FALLBACK_RESPONSES = {
        "starting_issue": "Starting issues usually come from a weak battery, starter motor fault, ignition switch / relay problem, fuel pump issue, or an immobilizer / wiring fault. A battery, starter, and ignition-system check is recommended.",
        "engine_issue": "Engine issues need immediate attention. If you hear knocking, overheating, smoke, or loss of power, stop driving and get a diagnostic scan.",
        "cooling_issue": "Cooling system problems can come from low coolant, a leaking radiator, a faulty thermostat, or a weak fan. Check the coolant level, radiator hoses, and fan operation before the engine overheats.",
        "brake_issue": "Brake problems need urgent attention. Please visit a workshop now if the pedal feels soft or braking power is reduced.",
        "brake_fluid_issue": "Brake fluid issues can make the pedal soft or spongy and reduce braking power. The brake system should be inspected immediately.",
        "electrical_issue": "Electrical issues can come from a weak battery, bad alternator charging, starter relay problems, loose terminals, or wiring faults. A battery voltage and charging-system test is recommended.",
        "suspension_issue": "Suspension or steering vibration can come from worn shocks, weak bushes, loose tie-rod ends, uneven tyres, bent rims, or wheel alignment issues. A suspension and alignment inspection is recommended.",
        "fuel_average": "Low fuel average can happen because of dirty air filters, weak oxygen sensors, injector issues, tyre pressure, heavy traffic use, or a misfiring engine. A tune-up and fuel-system check are recommended.",
        "ac_issue": "AC issues are usually caused by low refrigerant, compressor faults, blocked condenser fins, or airflow problems. If you share the exact symptom, I can help narrow it down quickly.",
        "tyre_issue": "Tyre problems can come from punctures, low pressure, uneven wear, or wheel balance issues. Please check tyre pressure and sidewall damage.",
        "alignment_issue": "Wheel alignment problems can cause pulling, uneven tyre wear, and unstable steering. A proper alignment check will usually fix it.",
        "heater_issue": "Heater problems can be caused by low coolant, a stuck thermostat, a blocked heater core, or a blower issue. Please check whether warm air is coming through at all.",
        "gasket_issue": "Gasket problems can lead to coolant loss, oil mixing, overheating, or white smoke. A head gasket check is important if these symptoms appear.",
        "leakage_issue": "Leakage can come from hoses, seals, the radiator, brake lines, gearbox, or engine oil seals. Please tell me which fluid is leaking so I can narrow it down.",
        "gear_oil_issue": "Gear oil problems can cause hard shifting, whining noise, or gearbox wear. Check the transmission oil level and leakage.",
        "maintenance_help": "Regular maintenance extends your vehicle life significantly. Follow the manufacturer's service schedule and keep oil, filters, tyres, and coolant in check.",
        "book_appointment": "We're open Monday-Saturday, 9 AM to 6 PM. Call 0300-1234567 to book.",
        "ask_price": "Pricing depends on the specific service needed. Please share the job details for a proper quotation.",
        "complaint": "We value your feedback. Please share the complaint details and we will help resolve it.",
        "workshop_location": "Our workshop is located at Main Road, Lahore.",
        "diagnose_issue": "Please share the vehicle model/year, exact symptom, when it started, and whether there is smoke, vibration, noise, or a leak so I can narrow it down.",
        "out_of_scope": "I can only help with vehicle and workshop issues. If you share the car model and exact problem, I can assist you.",
    }

    ISSUE_POST_TEMPLATE = (
        "Please share these details so I can turn it into a proper workshop post:\n"
        "- Vehicle model/year\n"
        "- Exact symptoms\n"
        "- When the issue started\n"
        "- Whether it happens hot or cold\n"
        "- Warning lights\n"
        "- Smoke, noise, vibration, or leak\n"
        "- Any recent repair or accident history"
    )

    ISSUE_POST_BY_INTENT = {
        "starting_issue": {
            "issue": "Vehicle not starting / starter system concern",
            "symptoms": [
                "Engine cranks slowly or does not crank at all",
                "Battery light or starting trouble appears",
                "Vehicle may start sometimes and fail sometimes",
            ],
            "cause": "Weak battery, starter motor fault, ignition switch / relay issue, fuel pump issue, or wiring fault",
        },
        "cooling_issue": {
            "issue": "Engine overheating",
            "symptoms": [
                "Temperature bar rises, especially in traffic",
                "Coolant level drops over time",
                "Cooling fan/radiator performance feels weak",
            ],
            "cause": "Radiator leakage, thermostat fault, fan issue, or coolant loss",
        },
        "brake_issue": {
            "issue": "Brake pedal softness / weak braking",
            "symptoms": [
                "Brake pedal feels soft or spongy",
                "Stopping distance has increased",
                "Braking confidence reduced at low/high speed",
            ],
            "cause": "Low brake fluid, air in brake lines, worn pads, or hydraulic leak",
        },
        "engine_issue": {
            "issue": "Engine knocking / abnormal engine noise",
            "symptoms": [
                "Knocking/ticking noise from engine",
                "Power delivery feels weak",
                "Noise may increase under load",
            ],
            "cause": "Low oil pressure, bearing wear, ignition/fuel timing, or poor fuel quality",
        },
        "heater_issue": {
            "issue": "Cabin heater not working properly",
            "symptoms": [
                "Cabin air stays cold",
                "Heater airflow inconsistent",
                "Heating performance poor in traffic",
            ],
            "cause": "Low coolant, blocked heater core, thermostat fault, or blower issue",
        },
        "electrical_issue": {
            "issue": "Battery low warning / electrical charging issue",
            "symptoms": [
                "Battery warning light appears on dashboard",
                "Car may feel weak on startup or after short trips",
                "Lights or accessories may feel dim or unstable",
            ],
            "cause": "Weak battery, alternator charging fault, terminal issue, wiring fault, or ECU drain",
        },
        "ac_issue": {
            "issue": "AC cooling weak / AC gas or compressor issue",
            "symptoms": [
                "AC cooling becomes weak, especially in traffic",
                "Airflow may feel normal but temperature stays warm",
                "Cooling may improve and then drop again",
            ],
            "cause": "Low refrigerant, compressor weakness, condenser airflow issue, or cabin filter blockage",
        },
        "gear_oil_issue": {
            "issue": "Transmission jerks / shifting concern",
            "symptoms": [
                "Jerks while shifting or acceleration",
                "Gear changes feel delayed or rough",
                "Vehicle may feel weak under load",
            ],
            "cause": "Low gear oil, solenoid/valve body issue, CVT behavior, or gearbox wear",
        },
    }

    INSPECTION_DETAILS_BY_INTENT = {
        "starting_issue": [
            "Battery voltage under load",
            "Starter motor current draw",
            "Ignition switch / relay behavior",
            "Fuel pump and immobilizer response",
            "Wiring, terminals, and ground connections",
        ],
        "cooling_issue": [
            "Exact coolant leakage location",
            "Radiator blockage or pressure loss",
            "Thermostat and water-pump behavior",
            "Cooling fan performance under load",
            "True overheating root cause",
        ],
        "brake_issue": [
            "Brake fluid level and contamination",
            "Air in hydraulic brake lines",
            "Pad, disc, and caliper condition",
            "Master cylinder and line leakage",
            "Braking efficiency and safety risk",
        ],
        "engine_issue": [
            "Oil pressure and lubrication health",
            "Compression and internal engine condition",
            "Knocking source and severity",
            "Fuel/ignition quality and timing",
            "Risk of further engine damage",
        ],
        "heater_issue": [
            "Coolant flow to heater core",
            "Heater core blockage check",
            "Thermostat opening behavior",
            "Blower motor and airflow performance",
            "Cabin heating root cause",
        ],
    }

    NEXT_STEP_BY_INTENT = {
        "starting_issue": "If you want, tell me whether the engine is cranking slowly, clicking only, or not cranking at all.",
        "cooling_issue": "If you want, tell me whether the temperature rises only in traffic, only with AC on, or all the time.",
        "brake_issue": "If you want, tell me whether the pedal feels soft all the time or only after driving.",
        "brake_fluid_issue": "If you want, tell me whether the brake fluid is dropping or the pedal feels spongy.",
        "engine_issue": "If you want, tell me whether the noise happens on cold start, acceleration, or at idle.",
        "heater_issue": "If you want, tell me whether the cabin gets no heat at all or only weak heat.",
        "electrical_issue": "If you want, tell me whether the problem is with starting, charging, lights, or wiring.",
        "ac_issue": "If you want, tell me whether the AC is weak, not cooling, or making noise.",
        "diagnose_issue": "If you want, send the vehicle model and exact symptom and I will narrow it down.",
    }

    MODEL_DIAGNOSTIC_HINTS = {
        "toyota": {
            "cooling_issue": "Toyota cooling complaints usually need coolant level, radiator, fan, and thermostat testing.",
            "engine_issue": "Toyota engine noise or power loss usually needs oil pressure, plugs, injectors, and scan data.",
            "electrical_issue": "Toyota battery or charging warnings often need battery health and alternator output testing.",
        },
        "honda": {
            "cooling_issue": "Honda cooling complaints often need radiator, fan, and coolant inspection.",
            "engine_issue": "Honda engine knocking or misfire symptoms should be checked with oil pressure, timing, and scan data.",
            "electrical_issue": "Honda charging warnings can come from battery weakness, alternator output, or terminal issues.",
        },
        "haval h6": {
            "battery_issue": "Haval H6 battery warnings usually need a battery voltage check, terminal cleaning, alternator output test, and ECU/voltage drain inspection.",
            "electrical_issue": "Haval H6 electrical warnings often need charging-system testing, fuse checks, and ECU fault scanning.",
        },
        "h6": {
            "electrical_issue": "H6 battery or charging warnings usually need voltage, alternator, terminal, and ECU drain checks.",
            "cooling_issue": "H6 overheating should be checked for coolant loss, fan operation, and radiator blockage.",
        },
        "jolion": {
            "electrical_issue": "Jolion warning lights and charging complaints often need battery, alternator, and ECU scan checks.",
            "engine_issue": "Jolion engine response issues can come from sensor, fuel, or turbo-related faults.",
        },
        "sportage": {
            "electrical_issue": "Sportage battery or warning-light complaints usually need charging-system and ECU scanning.",
        },
        "civic": {
            "engine_issue": "Civic engine knocking or misfire symptoms should be checked with oil pressure, ignition timing, and engine scan data.",
            "cooling_issue": "Civic overheating symptoms need coolant level, radiator, fan, and thermostat inspection.",
        },
        "civic reborn": {
            "engine_issue": "Civic Reborn noise or misfire symptoms should be checked with oil pressure, plugs, and scan data.",
            "electrical_issue": "Civic Reborn battery warnings can come from the battery, alternator, or charging lines.",
        },
        "reborn": {
            "engine_issue": "Reborn engine issues should be checked with oil pressure, plugs, and engine scan data.",
        },
        "civic rebirth": {
            "engine_issue": "Civic Rebirth issues should be checked with oil pressure, plugs, and scan data.",
        },
        "rebirth": {
            "engine_issue": "Rebirth issues should be checked with oil pressure, plugs, and scan data.",
        },
        "city": {
            "electrical_issue": "City battery warnings usually need battery and alternator checks.",
            "cooling_issue": "City overheating needs coolant, radiator, and fan inspection.",
        },
        "corolla": {
            "engine_issue": "Corolla engine noise or power loss should be checked with oil pressure, fuel quality, and scan data.",
            "electrical_issue": "Corolla battery or charging warnings often point to battery health, alternator output, or terminal issues.",
        },
        "yaris": {
            "electrical_issue": "Yaris battery warnings often need battery and charging-system testing.",
            "engine_issue": "Yaris engine roughness or vibration should be checked with scan data and fuel delivery tests.",
        },
        "revo": {
            "engine_issue": "Revo engine or turbo complaints should be checked with boost, oil pressure, and scan data.",
            "electrical_issue": "Revo warning lights often need ECU and charging checks.",
        },
        "fortuner": {
            "engine_issue": "Fortuner noise or power complaints should be checked with oil pressure, scan data, and fuel delivery.",
            "electrical_issue": "Fortuner electrical warnings usually need battery, alternator, and ECU scan checks.",
        },
        "prado": {
            "engine_issue": "Prado knocking, smoke, or power loss should be checked with oil pressure, fuel, and scan data.",
            "electrical_issue": "Prado charging or warning-light issues often need battery and alternator testing.",
        },
        "land cruiser": {
            "engine_issue": "Land Cruiser engine issues should be checked with oil pressure, scan data, and fuel delivery.",
            "electrical_issue": "Land Cruiser battery or charging warnings often need battery and alternator testing.",
        },
        "aqua": {
            "electrical_issue": "Aqua hybrid and battery warnings should be checked with charging and hybrid system scan data.",
            "fuel_average": "Aqua fuel average complaints usually need hybrid battery health, tyre pressure, and service checks.",
        },
        "alto": {
            "cooling_issue": "Alto overheating complaints usually need radiator, coolant, and fan inspection.",
            "electrical_issue": "Alto battery warnings usually need battery and charging-system testing.",
        },
        "cultus": {
            "cooling_issue": "Cultus overheating or weak cooling needs radiator, coolant, and fan inspection.",
        },
        "wagonr": {
            "electrical_issue": "WagonR battery warnings often need battery and alternator testing.",
            "cooling_issue": "WagonR overheating needs coolant and radiator fan inspection.",
        },
        "swift": {
            "cooling_issue": "Swift overheating usually needs coolant, radiator, and fan inspection.",
            "engine_issue": "Swift knocking or misfire issues should be checked with oil, plugs, and scan data.",
        },
        "mehran": {
            "cooling_issue": "Mehran overheating usually needs coolant, radiator, and fan checks.",
            "engine_issue": "Mehran engine knocking or rough running should be checked for oil, plugs, and fuel delivery.",
        },
        "hyundai": {
            "electrical_issue": "Hyundai battery or warning-light complaints usually need battery, alternator, and ECU checks.",
        },
        "kia": {
            "electrical_issue": "Kia battery or warning-light complaints usually need battery, alternator, and ECU checks.",
        },
        "mg": {
            "electrical_issue": "MG warnings often need battery, alternator, and ECU scan checks.",
        },
        "alto": {
            "cooling_issue": "Alto overheating complaints usually need radiator, coolant, and fan inspection.",
            "electrical_issue": "Alto battery warnings usually need battery and charging-system testing.",
        },
    }

    ISSUE_PROFILES = {
        "starting_issue": {
            "title": "Starting system concern",
            "causes": ["Weak battery or loose terminals", "Starter motor or starter relay fault", "Ignition switch / immobilizer / wiring issue"],
            "inspection": ["battery voltage under load", "starter motor draw and relay", "ignition switch and immobilizer response", "cables, terminals, and ground points"],
            "risk": "Medium because the car may leave you stranded even if it is not mechanically damaged.",
            "drive_safe": "If it fails to start repeatedly, avoid being stuck in traffic or far from help.",
        },
        "cooling_issue": {
            "title": "Cooling system concern",
            "causes": ["Low coolant or leakage", "Radiator blockage or pressure loss", "Thermostat or fan control fault"],
            "inspection": ["coolant level and leak points", "radiator pressure and blockage", "fan relay / fan motor output", "thermostat opening temperature"],
            "risk": "High if the temperature keeps rising, because engine damage can happen quickly.",
            "drive_safe": "Avoid long driving or traffic until the cooling system is checked.",
        },
        "engine_issue": {
            "title": "Engine performance / noise concern",
            "causes": ["Oil pressure or lubrication issue", "Ignition or fuel delivery fault", "Internal wear or timing-related noise"],
            "inspection": ["oil level and oil pressure", "scan data / misfire codes", "fuel and ignition checks", "noise source under load"],
            "risk": "High if knocking, smoke, or power loss is present.",
            "drive_safe": "Drive only if the sound is light and temporary; otherwise stop and inspect soon.",
        },
        "brake_issue": {
            "title": "Brake safety concern",
            "causes": ["Low brake fluid", "Air in brake lines", "Pad / disc / caliper wear or leakage"],
            "inspection": ["pedal feel and brake fluid level", "line leakage and air bleeding", "pads, discs, and calipers", "stopping distance and safety check"],
            "risk": "Very high because braking issues are a direct safety risk.",
            "drive_safe": "Avoid highway speed and get the brakes checked as soon as possible.",
        },
        "electrical_issue": {
            "title": "Electrical / charging concern",
            "causes": ["Weak battery", "Alternator charging fault", "Loose terminal, relay, fuse, or wiring issue"],
            "inspection": ["battery voltage under load", "alternator charging output", "fuse / relay check", "wiring and ECU scan"],
            "risk": "Medium to high depending on whether the car is still starting reliably.",
            "drive_safe": "If the car is cutting out or not charging, avoid long trips.",
        },
        "ac_issue": {
            "title": "AC / cooling comfort concern",
            "causes": ["Low refrigerant or leakage", "Compressor pressure issue", "Condenser airflow or cabin filter blockage"],
            "inspection": ["gas pressure / leak test", "compressor and clutch operation", "condenser and fan airflow", "cabin filter and vent airflow"],
            "risk": "Usually not dangerous, but it can become costly if the compressor runs weak for too long.",
            "drive_safe": "You can usually drive, but the comfort system should be checked when convenient.",
        },
        "heater_issue": {
            "title": "Cabin heating concern",
            "causes": ["Low coolant", "Heater core blockage", "Thermostat or blower issue"],
            "inspection": ["coolant flow to heater core", "heater core blockage", "thermostat behavior", "blower airflow"],
            "risk": "Low to medium unless coolant loss or overheating is also happening.",
            "drive_safe": "Usually safe for short driving if engine temperature is normal.",
        },
        "gasket_issue": {
            "title": "Head gasket / sealing concern",
            "causes": ["Gasket leak", "Coolant mixing with oil", "Compression loss"],
            "inspection": ["coolant and oil condition", "compression / leakage test", "pressure test", "white smoke or overheating confirmation"],
            "risk": "Very high because it can damage the engine fast.",
            "drive_safe": "Stop driving if coolant is mixing, smoke is heavy, or overheating is repeated.",
        },
        "brake_fluid_issue": {
            "title": "Brake hydraulic concern",
            "causes": ["Fluid leak", "Air in brake lines", "Master cylinder or caliper fault"],
            "inspection": ["fluid level and leak points", "line bleeding", "master cylinder and calipers", "pedal pressure test"],
            "risk": "Very high because hydraulic loss can remove braking power.",
            "drive_safe": "Avoid driving until the brake system is inspected.",
        },
        "leakage_issue": {
            "title": "Fluid leakage concern",
            "causes": ["Hose or seal leak", "Radiator / AC / oil / brake line leak", "Pump or tank seepage"],
            "inspection": ["identify the leaking fluid", "trace the leak origin", "pressure test if needed", "check related hoses and seals"],
            "risk": "Varies by fluid; brake, oil, or coolant leaks should be treated urgently.",
            "drive_safe": "Do not ignore active fluid loss, especially brake fluid, oil, or coolant.",
        },
        "suspension_issue": {
            "title": "Suspension / steering concern",
            "causes": ["Weak shocks or bushes", "Loose tie-rod / ball joint", "Wheel balance or alignment issue"],
            "inspection": ["suspension play check", "alignment and balance", "tyre and rim condition", "front-end bushings / joints"],
            "risk": "Medium because it can affect control and tyre wear.",
            "drive_safe": "Usually driveable short-term, but vibration or pulling should be checked soon.",
        },
        "fuel_average": {
            "title": "Fuel economy concern",
            "causes": ["Injector / throttle body issue", "Weak oxygen or airflow sensor", "Tyre pressure / driving pattern / maintenance issue"],
            "inspection": ["scan for sensor data", "air and fuel delivery check", "tyre pressure and service history", "throttle body / injector cleaning"],
            "risk": "Low for safety, but it can become expensive over time.",
            "drive_safe": "Safe to drive, but a tune-up can improve the average.",
        },
        "gear_oil_issue": {
            "title": "Transmission / gearbox concern",
            "causes": ["Low gear oil", "Valve body / solenoid issue", "CVT or gearbox wear"],
            "inspection": ["oil level and quality", "scan and shifting behavior", "leak points", "gearbox noise and jerks"],
            "risk": "High if shifting is hard, jerky, or slipping.",
            "drive_safe": "Avoid aggressive driving; gearbox issues can worsen fast.",
        },
    }

    def __init__(self, root_dir: Optional[Path | str] = None):
        self.root_dir = Path(root_dir) if root_dir else Path(__file__).resolve().parent
        self.model_zip_path = self.root_dir / "vehicle_model.zip"
        self.model_dir = self.root_dir / "vehicle_model"
        self.index_path = self.root_dir / "vehicle_index.faiss"
        self.dataset_path = self.root_dir / "dataset.pkl"

        self.model = None
        self.index = None
        self.dataset: List[KnowledgeItem] = []
        self.questions: List[str] = []
        self.answers: List[str] = []
        self.normalized_questions: List[str] = []
        self.question_embeddings: Optional[np.ndarray] = None
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.faiss_available = False
        self.ready = False
        self.index_metric_name = "cosine"

        self.reload()

    def reload(self) -> None:
        """Reload model artifacts from disk."""
        self.cache.clear()
        self._ensure_model_extracted()
        self._load_model()
        self._load_dataset()
        self._load_faiss_index()
        self._build_embeddings()
        self.ready = bool(self.model and self.dataset)

    def _ensure_model_extracted(self) -> None:
        if self.model_dir.exists() and (self.model_dir / "config.json").exists():
            return
        if not self.model_zip_path.exists():
            raise FileNotFoundError(f"Model archive not found: {self.model_zip_path}")
        self.root_dir.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(self.model_zip_path, "r") as zf:
            zf.extractall(self.root_dir)
        if not (self.model_dir / "config.json").exists():
            raise RuntimeError("Model archive was extracted but config.json is still missing")

    def _load_model(self) -> None:
        if SentenceTransformer is None:
            raise RuntimeError("sentence-transformers is required. Install it with: pip install sentence-transformers")
        self.model = SentenceTransformer(str(self.model_dir), device="cpu")
        LOGGER.info("MiniLM model loaded from %s", self.model_dir)

    def _load_dataset(self) -> None:
        if not self.dataset_path.exists():
            raise FileNotFoundError(f"dataset.pkl not found: {self.dataset_path}")
        with open(self.dataset_path, "rb") as handle:
            raw_dataset = pickle.load(handle)
        if not isinstance(raw_dataset, list):
            raise ValueError("dataset.pkl must contain a list of knowledge items")

        parsed: List[KnowledgeItem] = []
        for item in raw_dataset:
            if not isinstance(item, dict):
                continue
            question = str(item.get("question") or item.get("text") or item.get("query") or "").strip()
            answer = str(item.get("answer") or item.get("response") or item.get("reply") or "").strip()
            if question and answer:
                parsed.append(KnowledgeItem(question=question, answer=answer, raw=item))

        if not parsed:
            raise ValueError("No usable question/answer pairs found in dataset.pkl")

        self.dataset = parsed
        self.questions = [item.question for item in parsed]
        self.answers = [item.answer for item in parsed]
        self.normalized_questions = [self.normalize_text(q) for q in self.questions]
        LOGGER.info("Loaded %d knowledge items", len(self.dataset))

    def _load_faiss_index(self) -> None:
        self.index = None
        self.faiss_available = False
        if faiss is None:
            LOGGER.warning("faiss is not installed; using cosine fallback over embeddings")
            return
        if not self.index_path.exists():
            LOGGER.warning("FAISS index not found at %s; using cosine fallback", self.index_path)
            return
        try:
            self.index = faiss.read_index(str(self.index_path))
            self.faiss_available = True
            metric_type = getattr(self.index, "metric_type", None)
            self.index_metric_name = "inner_product" if metric_type == getattr(faiss, "METRIC_INNER_PRODUCT", -1) else "l2"
            LOGGER.info(
                "FAISS index loaded (%s, d=%s, ntotal=%s)",
                self.index_metric_name,
                getattr(self.index, "d", "unknown"),
                getattr(self.index, "ntotal", "unknown"),
            )
        except Exception as exc:
            LOGGER.warning("Could not load FAISS index (%s); using cosine fallback", exc)
            self.index = None
            self.faiss_available = False

    def _build_embeddings(self) -> None:
        if not self.model:
            return
        self.question_embeddings = self.model.encode(
            self.normalized_questions,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        ).astype(np.float32)

    @staticmethod
    def _compact_spaces(text: str) -> str:
        return re.sub(r"\s+", " ", text).strip()

    @staticmethod
    def _contains_pattern(text: str, pattern: str) -> bool:
        if not pattern:
            return False
        escaped = re.escape(pattern.strip())
        if " " in pattern.strip():
            return re.search(rf"(?<!\w){escaped}(?!\w)", text) is not None
        return re.search(rf"(?<!\w){escaped}(?!\w)", text) is not None

    def normalize_text(self, text: str) -> str:
        text = (text or "").lower().strip()
        text = re.sub(r"[^\w\s]", " ", text)
        text = re.sub(r"\bover\s+heat(?:ing)?\b", "overheat", text)
        text = re.sub(r"\bheat\s*up\b", "heatup", text)
        text = self._compact_spaces(text)
        words = []
        for word in text.split():
            normalized = word
            for standard, variants in self.ROMAN_URDU_NORMALIZATION.items():
                if word == standard or word in variants:
                    normalized = standard
                    break
            words.append(normalized)
        while words and words[0] in self.GREETING_TOKENS:
            words.pop(0)
        return self._compact_spaces(" ".join(words))

    def detect_language(self, text: str) -> str:
        text_lower = (text or "").lower()
        roman_markers = {"gari", "nahi", "hai", "kya", "karein", "kr", "par", "masla", "issue", "problem", "ho", "rhi", "rha"}
        english_markers = {"engine", "battery", "radiator", "coolant", "brake", "suspension", "appointment", "price", "quote", "diagnose"}
        roman_count = sum(1 for token in roman_markers if token in text_lower)
        english_count = sum(1 for token in english_markers if token in text_lower)
        if roman_count >= 3 and english_count >= 1:
            return "mixed"
        if roman_count >= 3:
            return "urdu"
        if roman_count >= 1 and english_count >= 1:
            return "mixed"
        return "en"

    def extract_vehicle_model(self, text: str) -> Optional[str]:
        text_lower = (text or "").lower()
        for model in sorted(self.VEHICLE_MODELS, key=len, reverse=True):
            if model in text_lower:
                return model
        return None

    def is_vehicle_related(self, text: str) -> bool:
        text_lower = (text or "").lower()
        if any(term in text_lower for term in self.VEHICLE_TERMS):
            return True
        return self.extract_vehicle_model(text) is not None

    def is_issue_post_request(self, text: str) -> bool:
        text_lower = (text or "").lower()
        triggers = (
            "issue post",
            "post issue",
            "what to write",
            "how to write",
            "posting issue",
            "write issue",
            "summarize my problem",
            "turn this into a post",
            "help me post",
            "quotation",
            "quote",
        )
        return any(trigger in text_lower for trigger in triggers) or ("issue" in text_lower and "post" in text_lower)

    def _is_follow_up_query(self, text: str) -> bool:
        normalized = self.normalize_text(text)
        trigger_hit = any(trigger in normalized for trigger in (
            "us se",
            "is se",
            "isse",
            "wo kya",
            "ye kya",
            "kya hoga",
            "kya matlab",
            "inspection se kya hoga",
            "what about it",
            "what does it mean",
            "what will happen",
            "what next",
            "why is inspection needed",
            "why inspection",
            "why",
            "safe to drive",
            "is it safe to drive",
            "can i drive",
            "continue driving",
        ))
        short_and_ambiguous = len(normalized.split()) <= 4 and not self.is_vehicle_related(normalized) and not self.is_issue_post_request(normalized)
        return trigger_hit or short_and_ambiguous

    def _extract_context_from_history(self, history: Optional[Sequence[Dict[str, Any]]]) -> Dict[str, Any]:
        context = {
            "last_user_message": "",
            "last_bot_message": "",
            "last_intent": None,
            "last_vehicle_model": None,
            "last_domain_intent": None,
        }
        if not history:
            return context

        for entry in reversed(list(history)):
            if not isinstance(entry, dict):
                continue
            user_text = str(entry.get("user") or entry.get("message") or entry.get("query") or "").strip()
            bot_text = str(entry.get("bot") or entry.get("response") or "").strip()
            intent = entry.get("intent")
            vehicle_model = entry.get("vehicleModel") or entry.get("vehicle_model")

            if user_text and not context["last_user_message"]:
                context["last_user_message"] = user_text
            if bot_text and not context["last_bot_message"]:
                context["last_bot_message"] = bot_text
            if intent and not context["last_intent"] and str(intent) != "out_of_scope":
                context["last_intent"] = str(intent)
            if intent and not context["last_domain_intent"] and str(intent) not in {"out_of_scope", "issue_post_assistance"}:
                context["last_domain_intent"] = str(intent)
            if vehicle_model and not context["last_vehicle_model"] and str(vehicle_model).strip().lower() != "unknown":
                context["last_vehicle_model"] = str(vehicle_model).strip().lower()

            has_recent_turn = bool(context["last_user_message"] and context["last_bot_message"] and context["last_intent"])
            has_domain_for_issue_post = context["last_intent"] != "issue_post_assistance" or bool(context["last_domain_intent"])
            if has_recent_turn and has_domain_for_issue_post:
                break

        if not context["last_intent"] and context["last_bot_message"]:
            derived_intent = self.infer_intent(context["last_bot_message"], context["last_bot_message"])
            if derived_intent != "out_of_scope":
                context["last_intent"] = derived_intent
        if not context["last_vehicle_model"] and context["last_user_message"]:
            context["last_vehicle_model"] = self.extract_vehicle_model(context["last_user_message"])
        return context

    def _build_contextual_issue_post(self, context: Dict[str, Any], explicit_vehicle_model: Optional[str]) -> Optional[str]:
        last_intent = context.get("last_intent")
        if not last_intent:
            return None
        template = self.ISSUE_POST_BY_INTENT.get(last_intent)
        if not template:
            return None

        vehicle_model = explicit_vehicle_model or context.get("last_vehicle_model") or "Vehicle"
        title_vehicle = vehicle_model.title() if isinstance(vehicle_model, str) else "Vehicle"
        symptoms_block = "\n".join(f"• {item}" for item in template["symptoms"])
        return (
            f"Issue:\n{template['issue']}\n\n"
            f"Vehicle:\n{title_vehicle}\n\n"
            f"Symptoms:\n{symptoms_block}\n\n"
            f"Possible Cause:\n{template['cause']}\n\n"
            "Inspection Recommended."
        )

    def _contextual_follow_up_response(self, context: Dict[str, Any], query: str = "") -> Dict[str, Any]:
        last_intent = context.get("last_intent") or "diagnose_issue"
        if last_intent == "issue_post_assistance" and context.get("last_domain_intent"):
            last_intent = context.get("last_domain_intent")
        last_vehicle_model = context.get("last_vehicle_model")
        signals = self._extract_query_signals(query)

        if last_intent == "out_of_scope":
            return {}

        if last_intent == "issue_post_assistance":
            response = (
                "If you share the exact issue details, I can turn them into a proper workshop post. "
                "Include symptoms, when it started, warning lights, and any noise, smoke, or leakage."
            )
            intent = "issue_post_assistance"
            confidence = 0.9
        elif last_intent == "cooling_issue":
            details = self.INSPECTION_DETAILS_BY_INTENT["cooling_issue"]
            bullets = "\n".join(f"• {item}" for item in details)
            response = (
                "This inspection can help identify:\n"
                f"{bullets}\n\n"
                "This helps mechanics diagnose the cooling system properly."
            )
            intent = "cooling_issue"
            confidence = 0.88
        elif last_intent == "engine_issue":
            details = self.INSPECTION_DETAILS_BY_INTENT["engine_issue"]
            bullets = "\n".join(f"• {item}" for item in details)
            response = (
                "This inspection can help identify:\n"
                f"{bullets}\n\n"
                "This helps mechanics diagnose the engine problem accurately."
            )
            intent = "engine_issue"
            confidence = 0.88
        elif last_intent == "brake_issue":
            details = self.INSPECTION_DETAILS_BY_INTENT["brake_issue"]
            bullets = "\n".join(f"• {item}" for item in details)
            response = (
                "This inspection can help identify:\n"
                f"{bullets}\n\n"
                "This helps mechanics restore safe braking performance."
            )
            intent = "brake_issue"
            confidence = 0.88
        elif last_intent == "electrical_issue":
            response = (
                "Inspection helps test battery voltage, alternator charging, starter draw, and wiring faults. "
                "That is how the real electrical problem is isolated."
            )
            intent = "electrical_issue"
            confidence = 0.86
        elif last_intent == "starting_issue":
            details = self.INSPECTION_DETAILS_BY_INTENT["starting_issue"]
            bullets = "\n".join(f"• {item}" for item in details)
            response = (
                "This inspection can help identify:\n"
                f"{bullets}\n\n"
                "This helps mechanics isolate whether the issue is in the battery, starter, ignition, or wiring."
            )
            intent = "starting_issue"
            confidence = 0.88
        elif last_intent == "ac_issue":
            response = (
                "Inspection helps check gas level, compressor pressure, condenser airflow, and cabin filter blockage. "
                "That is why AC symptoms need a proper check instead of guessing."
            )
            intent = "ac_issue"
            confidence = 0.86
        else:
            response = self.FALLBACK_RESPONSES["diagnose_issue"]
            intent = last_intent
            confidence = 0.7

        if signals["safety"]:
            profile = self.ISSUE_PROFILES.get(last_intent)
            if profile:
                response = f"{response}\n\n{profile['risk']}\n{profile['drive_safe']}"
            else:
                response = f"{response}\n\nIf the issue is getting worse, avoid long trips until a mechanic checks it."

        if last_vehicle_model and "\n" not in response:
            response = f"For your {last_vehicle_model}, {response[0].lower() + response[1:]}"

        return {
            "response": response,
            "intent": intent,
            "confidence": confidence,
            "source": "contextual_follow_up",
            "vehicle_model": last_vehicle_model,
        }

    def _match_model_hint(self, vehicle_model: Optional[str], intent: str) -> Optional[str]:
        if not vehicle_model:
            return None
        model_key = vehicle_model.lower().strip()
        for known_model, hints in self.MODEL_DIAGNOSTIC_HINTS.items():
            if known_model in model_key:
                return hints.get(intent) or next(iter(hints.values()), None)
        return None

    def _extract_query_signals(self, query: str) -> Dict[str, bool]:
        normalized = self.normalize_text(query)
        signals = {
            "follow_up": self._is_follow_up_query(query),
            "safety": any(word in normalized for word in ("safe", "danger", "dangerous", "drive", "continue driving", "can i drive", "road trip", "urgent", "immediately")),
            "inspection": any(word in normalized for word in ("inspection", "test", "check", "prove", "what will this prove", "what will inspection prove", "diagnose")),
            "cost": any(word in normalized for word in ("cost", "kharcha", "price", "charge", "estimate", "kitna", "expensive")),
            "post": self.is_issue_post_request(query),
        }
        return signals

    def _build_premium_layer(self, intent: str, query: str, vehicle_model: Optional[str], base_response: str, context: Dict[str, Any]) -> str:
        if intent in {"out_of_scope", "issue_post_assistance"}:
            return base_response

        profile = self.ISSUE_PROFILES.get(intent)
        if not profile:
            return base_response

        signals = self._extract_query_signals(query)
        lines: List[str] = [base_response.rstrip()]

        model_hint = self._match_model_hint(vehicle_model or context.get("last_vehicle_model"), intent)
        if model_hint:
            lines.append(model_hint)

        if signals["safety"]:
            lines.append(profile["risk"])
            lines.append(profile["drive_safe"])

        if signals["inspection"]:
            inspection_lines = "\n".join(f"• {item}" for item in profile["inspection"])
            lines.append("This inspection can help identify:")
            lines.append(inspection_lines)
            lines.append(f"This helps mechanics diagnose the {profile['title'].lower()} properly.")

        if signals["cost"]:
            lines.append("Cost usually depends on the exact fault, parts needed, and whether repair or replacement is required.")

        if not signals["inspection"] and not signals["cost"]:
            causes = "\n".join(f"• {item}" for item in profile["causes"])
            lines.append("Possible causes:")
            lines.append(causes)
            lines.append(profile["drive_safe"])

        next_step = self.NEXT_STEP_BY_INTENT.get(intent)
        if next_step and intent != context.get("last_intent"):
            lines.append(next_step)

        return "\n\n".join(lines)

    def _enhance_response(self, intent: str, response: str, query: str, vehicle_model: Optional[str]) -> str:
        if intent in {"out_of_scope", "issue_post_assistance"}:
            return response

        model_hint = self._model_specific_hint(intent, vehicle_model, query)
        if model_hint and model_hint not in response:
            response = f"{response}\n\n{model_hint}"

        next_step = self.NEXT_STEP_BY_INTENT.get(intent)
        if not next_step:
            return response

        normalized_query = self.normalize_text(query)
        if any(word in normalized_query for word in ("what next", "kya hoga", "inspection se kya hoga", "why", "how")):
            return response

        if vehicle_model and not response.lower().startswith(f"for your {vehicle_model}"):
            response = f"For your {vehicle_model}, {response[0].lower() + response[1:]}"

        if next_step not in response:
            response = f"{response}\n\n{next_step}"
        return response

    def _model_specific_hint(self, intent: str, vehicle_model: Optional[str], query: str) -> str:
        model_key = self.normalize_text(vehicle_model or "")
        if not model_key:
            return ""

        hints = self.MODEL_DIAGNOSTIC_HINTS.get(model_key)
        if not hints:
            return ""

        normalized_query = self.normalize_text(query)
        if intent == "electrical_issue" or any(word in normalized_query for word in ("battery", "voltage", "charging", "starter", "alternator", "warning light")):
            return hints.get("battery_issue") or hints.get("electrical_issue") or ""
        if intent == "starting_issue" or any(word in normalized_query for word in ("start", "starting", "crank", "cranking", "self", "won't start", "wont start", "not starting")):
            return hints.get("starting_issue") or hints.get("electrical_issue") or hints.get("battery_issue") or ""
        if intent == "cooling_issue" or any(word in normalized_query for word in ("overheat", "overheating", "coolant", "radiator", "heatup")):
            return hints.get("cooling_issue") or ""
        if intent == "engine_issue" or any(word in normalized_query for word in ("engine", "knock", "knocking", "misfire", "power")):
            return hints.get("engine_issue") or ""
        return hints.get(intent, "")

    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        text_lower = (text or "").lower()
        found: List[str] = []
        categories: List[str] = []
        category_map = {
            "engine_parts": ("engine", "cylinder", "piston", "valve", "gasket"),
            "cooling": ("radiator", "coolant", "thermostat", "fan"),
            "electrical": ("battery", "alternator", "starter", "lights", "meter", "ecu"),
            "brake_parts": ("brake", "pad", "rotor", "caliper", "fluid"),
            "suspension": ("shock", "spring", "suspension", "linkage", "bush", "bushing", "strut"),
            "ac_parts": ("ac", "compressor", "refrigerant", "condenser"),
            "fuel": ("fuel", "injector", "pump", "filter", "petrol", "diesel"),
            "tires": ("tire", "tyre", "wheel", "alignment", "balance", "rim"),
            "transmission": ("gear", "gear oil", "transmission", "gearbox", "clutch", "cvt"),
            "heater": ("heater", "heating", "heat", "blower"),
            "body_leak": ("leak", "leakage", "drip", "seep", "oil loss", "coolant loss"),
            "electrical_system": ("wiring", "wire", "electronics", "circuit", "fuse", "short", "harness"),
        }
        for category, items in category_map.items():
            for token in items:
                if token in text_lower:
                    found.append(token)
                    categories.append(category)
        return {"found": sorted(set(found)), "categories": sorted(set(categories))}

    def infer_intent(self, text: str, semantic_question: str = "") -> str:
        text_normalized = self.normalize_text(text)
        for intent, patterns in self.RANKED_INTENTS:
            if any(self._contains_pattern(text_normalized, pattern) for pattern in patterns):
                return intent

        question_normalized = self.normalize_text(semantic_question)
        for intent, patterns in self.RANKED_INTENTS:
            if any(self._contains_pattern(question_normalized, pattern) for pattern in patterns):
                return intent

        return "diagnose_issue" if self.is_vehicle_related(text_normalized) else "out_of_scope"

    def _resolve_query_family(self, text: str) -> Optional[str]:
        normalized = self.normalize_text(text)
        for family, tokens in self.QUERY_FAMILIES.items():
            if any(token in normalized for token in tokens):
                return family
        return None

    def _score_match_quality(self, query_normalized: str, item: KnowledgeItem, semantic_score: float, family: Optional[str]) -> float:
        question_text = self.normalize_text(item.question)
        answer_text = self.normalize_text(item.answer)
        combined = f"{question_text} {answer_text}"

        query_tokens = set(query_normalized.split())
        item_tokens = set(combined.split())
        overlap = len(query_tokens & item_tokens)

        score = float(semantic_score)
        score += min(0.18, overlap * 0.03)

        if family:
            family_hints = self.FAMILY_RESPONSE_HINTS.get(family, set())
            hint_hits = sum(1 for hint in family_hints if hint in combined)
            score += min(0.22, hint_hits * 0.05)

            query_intent = self.infer_intent(query_normalized, "")
            item_intent = self.infer_intent(item.question, "")
            if query_intent not in {"diagnose_issue", "out_of_scope", "issue_post_assistance"} and item_intent not in {"diagnose_issue", "out_of_scope", "issue_post_assistance"}:
                if query_intent == item_intent:
                    score += 0.08
                else:
                    score -= 0.22

            if family == "cooling_issue":
                if any(term in combined for term in ("ac gas", "compressor weak", "cabin filter")) and not any(term in combined for term in ("coolant", "radiator", "thermostat", "water pump", "fan")):
                    score -= 0.25
            elif family == "engine_issue":
                if any(term in combined for term in ("ac gas", "compressor weak", "cabin filter")):
                    score -= 0.2

        return score

    def _rerank_results(self, query: str, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        family = self._resolve_query_family(query)
        normalized_query = self.normalize_text(query)
        reranked = []
        for result in results:
            item = self.dataset[result["index"]]
            quality = self._score_match_quality(normalized_query, item, result["score"], family)
            enriched = dict(result)
            enriched["rerank_score"] = round(quality, 4)
            reranked.append(enriched)
        reranked.sort(key=lambda item: item.get("rerank_score", item["score"]), reverse=True)
        return reranked

    def _search_faiss(self, normalized_query: str, top_k: int = 5) -> List[Tuple[int, float]]:
        if not self.faiss_available or self.index is None or self.model is None:
            return []
        query_vector = self.model.encode([normalized_query], convert_to_numpy=True, normalize_embeddings=True, show_progress_bar=False).astype(np.float32)
        distances, ids = self.index.search(query_vector, top_k)
        results: List[Tuple[int, float]] = []
        for idx, dist in zip(ids[0].tolist(), distances[0].tolist()):
            if idx < 0 or idx >= len(self.dataset):
                continue
            score = float(dist)
            if self.index_metric_name == "l2":
                score = max(0.0, 1.0 - score / 2.0)
            results.append((idx, score))
        return results

    def _search_fallback(self, normalized_query: str, top_k: int = 5) -> List[Tuple[int, float]]:
        if self.question_embeddings is None or self.model is None:
            return []
        query_vector = self.model.encode([normalized_query], convert_to_numpy=True, normalize_embeddings=True, show_progress_bar=False).astype(np.float32)[0]
        scores = np.dot(self.question_embeddings, query_vector)
        top_indices = np.argsort(-scores)[:top_k]
        return [(int(idx), float(scores[idx])) for idx in top_indices]

    def search(self, text: str, top_k: int = 5) -> List[Dict[str, Any]]:
        normalized_query = self.normalize_text(text)
        raw_results = self._search_faiss(normalized_query, top_k=max(top_k, 20))
        if not raw_results:
            raw_results = self._search_fallback(normalized_query, top_k=max(top_k, 20))

        results: List[Dict[str, Any]] = []
        for idx, score in raw_results:
            item = self.dataset[idx]
            results.append(
                {
                    "index": idx,
                    "question": item.question,
                    "answer": item.answer,
                    "score": round(float(score), 4),
                }
            )
        return self._rerank_results(text, results)[:top_k]

    def _score_to_confidence(self, score: float) -> float:
        if score <= 0:
            return 0.0
        if score >= 0.95:
            return 0.98
        if score >= 0.85:
            return 0.96
        if score >= 0.75:
            return 0.92
        if score >= 0.60:
            return 0.85
        if score >= 0.45:
            return 0.72
        return max(0.35, score)

    def _format_issue_post_response(self, vehicle_model: Optional[str]) -> str:
        if vehicle_model:
            return (
                f"I can help you write a clean workshop post for your {vehicle_model}.\n\n"
                f"{self.ISSUE_POST_TEMPLATE}\n\n"
                "Example format:\n"
                f"Vehicle: {vehicle_model}\n"
                "Issue: ...\n"
                "Symptoms: ...\n"
                "Started: ...\n"
                "Warning lights: ...\n"
                "Leak / noise / smoke: ..."
            )
        return (
            "I can help you write a clean workshop post.\n\n"
            f"{self.ISSUE_POST_TEMPLATE}\n\n"
            "If you want, send me the raw message and I will turn it into a polished issue post."
        )

    def _fallback_response(self, intent: str) -> str:
        return self.FALLBACK_RESPONSES.get(intent, self.FALLBACK_RESPONSES["diagnose_issue"])

    def answer(self, text: str, user_type: str = "customer", history: Optional[Sequence[Dict[str, Any]]] = None, use_cache: bool = True) -> Dict[str, Any]:
        query = (text or "").strip()
        normalized = self.normalize_text(query)
        context = self._extract_context_from_history(history)
        cache_key = normalized
        if history and self._is_follow_up_query(query):
            cache_key = "|".join(
                [
                    normalized,
                    str(context.get("last_intent") or ""),
                    str(context.get("last_vehicle_model") or ""),
                    self.normalize_text(context.get("last_user_message") or ""),
                ]
            )

        if use_cache and cache_key in self.cache:
            cached = dict(self.cache[cache_key])
            cached["timestamp"] = datetime.now().isoformat()
            return cached

        language = self.detect_language(query)
        vehicle_model = self.extract_vehicle_model(query)
        vehicle_related = self.is_vehicle_related(query)
        issue_post = self.is_issue_post_request(query)
        entities = self.extract_entities(query)

        if history and self._is_follow_up_query(query) and not issue_post and not vehicle_related:
            contextual = self._contextual_follow_up_response(context, query)
            if contextual:
                payload = self._build_payload(
                    response=contextual["response"],
                    intent=contextual["intent"],
                    confidence=contextual["confidence"],
                    text=query,
                    normalized=normalized,
                    language=language,
                    vehicle_model=contextual.get("vehicle_model") or vehicle_model,
                    entities=entities,
                    source=contextual["source"],
                )
                if use_cache:
                    self.cache[cache_key] = payload
                return payload

        if not query:
            payload = self._build_payload(
                response="Kripaya kuch likhen / Please type something",
                intent="out_of_scope",
                confidence=0.0,
                text=query,
                normalized=normalized,
                language=language,
                vehicle_model=vehicle_model,
                entities=entities,
                source="empty",
            )
            if use_cache:
                self.cache[cache_key] = payload
            return payload

        if issue_post:
            context_post = self._build_contextual_issue_post(context, vehicle_model)
            issue_post_response = context_post or self._format_issue_post_response(vehicle_model)
            payload = self._build_payload(
                response=issue_post_response,
                intent="issue_post_assistance",
                confidence=0.96,
                text=query,
                normalized=normalized,
                language=language,
                vehicle_model=vehicle_model,
                entities=entities,
                source="issue_post",
            )
            if use_cache:
                self.cache[cache_key] = payload
            return payload

        if not vehicle_related:
            payload = self._build_payload(
                response=self._fallback_response("out_of_scope"),
                intent="out_of_scope",
                confidence=0.0,
                text=query,
                normalized=normalized,
                language=language,
                vehicle_model=vehicle_model,
                entities=entities,
                source="out_of_scope",
            )
            if use_cache:
                self.cache[cache_key] = payload
            return payload

        search_results = self.search(query, top_k=5)
        best_match = search_results[0] if search_results else None
        best_score = float(best_match["score"]) if best_match else 0.0
        intent = self.infer_intent(query, best_match["question"] if best_match else "")
        confidence = self._score_to_confidence(best_score)

        if best_match:
            best_match_text = f"{best_match['question']} {best_match['answer']}".lower()
            family = self._resolve_query_family(query)
            if family == "cooling_issue" and any(term in self.normalize_text(query) for term in ("overheat", "overheating", "heatup", "coolant", "radiator", "temperature")):
                if any(term in best_match_text for term in ("ac gas", "compressor weak", "cabin filter")) and not any(term in best_match_text for term in ("coolant", "radiator", "thermostat", "water pump", "fan")):
                    fallback = next((item for item in search_results if any(term in f"{item['question']} {item['answer']}".lower() for term in ("coolant", "radiator", "heatup", "overheat", "temperature", "water pump", "fan"))), None)
                    if fallback:
                        best_match = fallback
                        best_score = float(best_match["score"])
                        intent = self.infer_intent(query, best_match["question"])
                        confidence = self._score_to_confidence(best_score)

        if best_match and best_score >= 0.55:
            response = best_match["answer"].replace("�", "-")
            if best_match and self._resolve_query_family(query) == "cooling_issue":
                best_text = f"{best_match['question']} {best_match['answer']}".lower()
                if any(term in self.normalize_text(query) for term in ("overheat", "overheating", "heatup", "coolant", "radiator", "temperature")) and any(term in best_text for term in ("ac gas", "compressor weak", "cabin filter")) and not any(term in best_text for term in ("coolant", "radiator", "thermostat", "water pump", "fan")):
                    response = self.FALLBACK_RESPONSES["cooling_issue"]
                if "ac" not in self.normalize_text(query):
                    response = re.sub(r"\bAC load\b", "cooling system", response, flags=re.IGNORECASE)
                    response = re.sub(r"\bAC system\b", "cooling system", response, flags=re.IGNORECASE)
                    response = re.sub(r"Cooling system aur cooling system inspection recommended hai\.", "Cooling system inspection recommended hai.", response, flags=re.IGNORECASE)
            if self._resolve_query_family(query) == "heater_issue":
                best_text = f"{best_match['question']} {best_match['answer']}".lower()
                if not any(term in best_text for term in ("heater", "heating", "warm air", "cold air", "blower")):
                    response = self.FALLBACK_RESPONSES["heater_issue"]
                    intent = "heater_issue"
                    confidence = 0.7
            if intent == "diagnose_issue" and "vehicle model/year" not in response.lower():
                response = (
                    f"{response}\n\nIf you share the vehicle model/year and whether the issue happens hot or cold, I can narrow it down further."
                )
            response = self._build_premium_layer(intent, query, vehicle_model, response, context)
            response = self._enhance_response(intent, response, query, vehicle_model)
            payload = self._build_payload(
                response=response,
                intent=intent,
                confidence=max(confidence, 0.72 if best_score >= 0.55 else 0.0),
                text=query,
                normalized=normalized,
                language=language,
                vehicle_model=vehicle_model,
                entities=entities,
                source="semantic_search",
                search_results=search_results,
            )
        else:
            response = self._fallback_response(intent)
            response = self._build_premium_layer(intent, query, vehicle_model, response, context)
            response = self._enhance_response(intent, response, query, vehicle_model)
            payload = self._build_payload(
                response=response,
                intent=intent,
                confidence=max(confidence, 0.35 if intent != "out_of_scope" else 0.0),
                text=query,
                normalized=normalized,
                language=language,
                vehicle_model=vehicle_model,
                entities=entities,
                source="fallback",
                search_results=search_results,
            )

        if use_cache:
            self.cache[cache_key] = payload
        return payload

    def _build_payload(
        self,
        response: str,
        intent: str,
        confidence: float,
        text: str,
        normalized: str,
        language: str,
        vehicle_model: Optional[str],
        entities: Dict[str, List[str]],
        source: str,
        search_results: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        payload = {
            "response": response,
            "intent": intent,
            "confidence": round(float(confidence), 4),
            "entities": entities.get("found", []),
            "ner_entities": {
                "component": entities.get("found", []),
                "category": entities.get("categories", []),
            }
            if entities.get("found")
            else None,
            "severity": self._infer_severity(intent),
            "vehicle_detected": vehicle_model or "unknown",
            "vehicle_model": vehicle_model,
            "language": language,
            "preprocessed_text": normalized,
            "source": source,
            "timestamp": datetime.now().isoformat(),
            "query": text,
        }
        if search_results:
            payload["top_matches"] = [
                {"question": item["question"], "score": item["score"]}
                for item in search_results[:3]
            ]
        return payload

    @staticmethod
    def _infer_severity(intent: str) -> str:
        if intent in {"emergency_help", "brake_issue", "brake_fluid_issue", "engine_issue", "gasket_issue"}:
            return "high"
        if intent in {"starting_issue", "suspension_issue", "cooling_issue", "gear_oil_issue", "electrical_issue", "leakage_issue", "ac_issue", "tyre_issue", "alignment_issue"}:
            return "medium"
        if intent in {"book_appointment", "ask_price", "maintenance_help", "issue_post_assistance", "fuel_average", "workshop_location"}:
            return "low"
        return "unknown"

    def cache_stats(self) -> Dict[str, Any]:
        return {
            "cached_queries": len(self.cache),
            "dataset_size": len(self.dataset),
            "faiss_loaded": self.faiss_available,
            "index_metric": self.index_metric_name,
            "model_loaded": self.model is not None,
        }

    def clear_cache(self) -> None:
        self.cache.clear()

    def get_similar_queries(self, query: str, threshold: float = 0.55, top_k: int = 5) -> List[Dict[str, Any]]:
        matches = []
        for item in self.search(query, top_k=top_k):
            if item["score"] >= threshold:
                matches.append(item)
        return matches

    def self_test(self) -> Dict[str, Any]:
        samples = {
            "roman_urdu": "meri gari engine oil kam kar rhi hai",
            "issue_post": "what to write in issue posting",
            "engine": "why is engine knocking",
            "cooling": "radiator issue",
            "out_of_scope": "what is the weather today",
        }
        results = {name: self.answer(text, use_cache=False) for name, text in samples.items()}
        return {
            "model_loaded": self.model is not None,
            "dataset_loaded": len(self.dataset),
            "faiss_loaded": self.faiss_available,
            "tests": results,
        }


def build_assistant(root_dir: Optional[Path | str] = None) -> VehicleSemanticAssistant:
    return VehicleSemanticAssistant(root_dir=root_dir)
