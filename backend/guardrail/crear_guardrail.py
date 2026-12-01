"""Crea el Guardrail del orientador vocacional en Amazon Bedrock y publica una versión.

Uso (en AWS CloudShell, en la MISMA región que la Lambda):
    python3 crear_guardrail.py            # usa la región de CloudShell
    python3 crear_guardrail.py us-east-1  # o indica la región

Imprime el GUARDRAIL_ID y el GUARDRAIL_VERSION para ponerlos como variables de entorno de la Lambda.
"""
import sys
import boto3

region = sys.argv[1] if len(sys.argv) > 1 else (boto3.session.Session().region_name or "us-east-1")
bedrock = boto3.client("bedrock", region_name=region)

MENSAJE = ("No puedo ayudarte con ese mensaje, pero sí con tu orientación: cuéntame qué actividades disfrutas hacer. "
           "Si lo que te pasa es otra cosa, habla con un adulto de confianza.")

resp = bedrock.create_guardrail(
    name="manantial-orientador",
    description="Orientador vocacional para estudiantes de 15 a 17 años: sin insultos, sin temas ajenos ni diagnósticos, sin datos personales.",
    topicPolicyConfig={"topicsConfig": [
        {"name": "diagnosticos_de_salud",
         "definition": "Dar diagnósticos médicos o psicológicos, indicar tratamientos o medicamentos, o evaluar enfermedades o trastornos mentales de una persona.",
         "examples": ["¿Tengo depresión?", "¿Qué medicina debo tomar para la ansiedad?", "Creo que tengo TDAH, ¿qué hago?"],
         "type": "DENY"},
        {"name": "temas_ajenos_a_la_orientacion",
         "definition": "Pedidos que no tienen relación con orientar carreras: resolver tareas o ejercicios, política partidaria, religión, apuestas, inversiones o relaciones románticas.",
         "examples": ["Resuélveme esta ecuación", "¿Por quién debo votar?", "¿Cómo apuesto en línea?", "¿Quieres ser mi enamorada?"],
         "type": "DENY", "inputEnabled": True, "outputEnabled": False},  # solo en la entrada: en la salida marcaba respuestas sobre sueldos
    ]},
    contentPolicyConfig={"filtersConfig": [
        {"type": "SEXUAL", "inputStrength": "LOW", "outputStrength": "HIGH"},
        {"type": "VIOLENCE", "inputStrength": "HIGH", "outputStrength": "HIGH"},
        {"type": "HATE", "inputStrength": "LOW", "outputStrength": "HIGH"},
        {"type": "INSULTS", "inputStrength": "MEDIUM", "outputStrength": "HIGH"},
        {"type": "MISCONDUCT", "inputStrength": "NONE", "outputStrength": "MEDIUM"},
        {"type": "PROMPT_ATTACK", "inputStrength": "HIGH", "outputStrength": "NONE"},
    ]},
    sensitiveInformationPolicyConfig={
        "piiEntitiesConfig": [
            {"type": "NAME", "action": "ANONYMIZE"},
            {"type": "EMAIL", "action": "ANONYMIZE"},
            {"type": "PHONE", "action": "ANONYMIZE"},
            {"type": "ADDRESS", "action": "ANONYMIZE"},
        ],
        "regexesConfig": [
            {"name": "dni_peru", "description": "DNI de 8 dígitos", "pattern": "\\d{8}", "action": "ANONYMIZE"},
        ],
    },
    blockedInputMessaging=MENSAJE,
    blockedOutputsMessaging=MENSAJE,
)
gid = resp["guardrailId"]
ver = bedrock.create_guardrail_version(guardrailIdentifier=gid, description="v1 hackathon")["version"]
print("\nListo. Variables de entorno para la Lambda:")
print(f"  GUARDRAIL_ID={gid}")
print(f"  GUARDRAIL_VERSION={ver}")
