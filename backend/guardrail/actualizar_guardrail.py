"""Ajusta el Guardrail existente (v3/v4): menos falsos positivos en mensajes de los jóvenes.
- HATE y INSULTS de entrada bajan de HIGH a LOW/MEDIUM (bloqueaban "la seguridad es solo para genios").
- Se quita la lista de groserías (marcaba palabras inocentes); INSULTS sigue cubriendo los ataques.
Uso (CloudShell): python3 actualizar_guardrail.py
"""
import boto3
R = "us-east-1"
b = boto3.client("bedrock", region_name=R)
lam = boto3.client("lambda", region_name=R)
FN = "manantial-orientador"
cfg = lam.get_function_configuration(FunctionName=FN)["Environment"]["Variables"]
gid = cfg["GUARDRAIL_ID"]
g = b.get_guardrail(guardrailIdentifier=gid)
filtros = []
for f in g["contentPolicy"]["filters"]:
    ent, sal = f["inputStrength"], f["outputStrength"]
    if f["type"] == "HATE":
        ent = "LOW"
    if f["type"] == "INSULTS":
        ent = "MEDIUM"
    if f["type"] == "SEXUAL":
        ent = "LOW"  # con HIGH marcaba "me gusta más de uno a uno, como con mis amigos"; el contenido explícito se sigue bloqueando
    filtros.append({"type": f["type"], "inputStrength": ent, "outputStrength": sal})
args = dict(guardrailIdentifier=gid, name=g["name"], description=g.get("description", ""),
            topicPolicyConfig={"topicsConfig": [dict({k: t[k] for k in ("name", "definition", "examples", "type")},
                                                     inputEnabled=True,
                                                     outputEnabled=(t["name"] != "temas_ajenos_a_la_orientacion"))
                                                for t in g["topicPolicy"]["topics"]]},
            contentPolicyConfig={"filtersConfig": filtros},
            sensitiveInformationPolicyConfig={
                "piiEntitiesConfig": [{"type": p["type"], "action": p["action"]} for p in g["sensitiveInformationPolicy"]["piiEntities"]],
                "regexesConfig": [{k: r[k] for k in ("name", "description", "pattern", "action")} for r in g["sensitiveInformationPolicy"].get("regexes", [])]},
            blockedInputMessaging=g["blockedInputMessaging"], blockedOutputsMessaging=g["blockedOutputsMessaging"])
b.update_guardrail(**args)
import time; time.sleep(5)
v = b.create_guardrail_version(guardrailIdentifier=gid, description="v5 sexual entrada LOW")["version"]
cfg["GUARDRAIL_VERSION"] = v
lam.update_function_configuration(FunctionName=FN, Environment={"Variables": cfg})
print("GUARDRAIL_VERSION ahora", v)
