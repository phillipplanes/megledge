"""Optimize the uploaded +Z-facing great white and add a lightweight swim rig."""
import base64
import copy
import json
import math
import struct
import subprocess
import tempfile
from pathlib import Path

SOURCE = 'Meshy_AI_great_white_shark_lowpoly_500_20261227_texture_remesh_tri.glb'

def prepare_great_white(root, filename=SOURCE, length=20.0):
    raw = (root / 'models' / filename).read_bytes()
    json_length = struct.unpack_from('<I', raw, 12)[0]
    original = json.loads(raw[20:20 + json_length])
    source_bin = raw[28 + json_length:]
    assert len(original['meshes']) == 1 and len(original['meshes'][0]['primitives']) == 1
    assert not original.get('skins') and not original.get('animations')
    assert original['nodes'] == [{'mesh': 0}], 'Review new source transforms before rebuilding.'
    doc = {key: copy.deepcopy(original[key]) for key in ['asset', 'meshes', 'materials', 'textures', 'images', 'samplers'] if key in original}
    doc['accessors'], doc['bufferViews'] = [], []
    output = bytearray()
    copied_views = {}

    def view(data, target=None):
        output.extend(b'\0' * (-len(output) % 4))
        item = {'buffer': 0, 'byteOffset': len(output), 'byteLength': len(data)}
        if target: item['target'] = target
        output.extend(data)
        doc['bufferViews'].append(item)
        return len(doc['bufferViews']) - 1

    def accessor(data, kind, components=5126, count=None, minimum=None, maximum=None, target=None):
        item = {'bufferView': view(data, target), 'componentType': components, 'count': count, 'type': kind}
        if minimum is not None: item['min'] = minimum
        if maximum is not None: item['max'] = maximum
        doc['accessors'].append(item)
        return len(doc['accessors']) - 1

    primitive = original['meshes'][0]['primitives'][0]
    pos_acc = original['accessors'][primitive['attributes']['POSITION']]
    pos_view = original['bufferViews'][pos_acc['bufferView']]
    offset = pos_view.get('byteOffset', 0) + pos_acc.get('byteOffset', 0)
    positions = [struct.unpack_from('<fff', source_bin, offset + i * pos_view.get('byteStride', 12)) for i in range(pos_acc['count'])]
    low = [min(p[k] for p in positions) for k in range(3)]
    high = [max(p[k] for p in positions) for k in range(3)]
    scale = length / (high[2] - low[2])
    center = [(low[k] + high[k]) / 2 for k in range(3)]
    positions = [tuple((p[k] - center[k]) * scale for k in range(3)) for p in positions]
    lo = [min(p[k] for p in positions) for k in range(3)]
    hi = [max(p[k] for p in positions) for k in range(3)]
    position_id = accessor(b''.join(struct.pack('<fff', *p) for p in positions), 'VEC3', count=len(positions), minimum=lo, maximum=hi, target=34962)

    def copy_accessor(index):
        a = copy.deepcopy(original['accessors'][index])
        assert 'sparse' not in a
        v = original['bufferViews'][a['bufferView']]
        if a['bufferView'] not in copied_views:
            data = source_bin[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
            copied_views[a['bufferView']] = view(data, v.get('target'))
            if 'byteStride' in v: doc['bufferViews'][-1]['byteStride'] = v['byteStride']
        a['bufferView'] = copied_views[a['bufferView']]
        doc['accessors'].append(a)
        return len(doc['accessors']) - 1

    runtime_primitive = doc['meshes'][0]['primitives'][0]
    runtime_primitive['attributes'] = {name: position_id if name == 'POSITION' else copy_accessor(index)
        for name, index in primitive['attributes'].items()}
    runtime_primitive['indices'] = copy_accessor(primitive['indices'])

    # Five overlapping spine segments and two lightly weighted fin stabilizers.
    spine = [4.0, 1.0, -2.2, -5.6, -8.0]
    bone_positions = [(0, 0, z) for z in spine] + [(-1.3, -0.6, 1.2), (1.3, -0.6, 1.2)]
    names = ['head', 'body', 'rear_body', 'peduncle', 'tail', 'pectoral_left', 'pectoral_right']
    nodes = [{'name': 'great-white', 'children': [1, 2]}, {'name': 'great-white-mesh', 'mesh': 0, 'skin': 0}]
    for i, (x, y, z) in enumerate(bone_positions):
        parent = i - 1 if 0 < i < 5 else 0 if i >= 5 else None
        p = bone_positions[parent] if parent is not None else (0, 0, 0)
        node = {'name': 'white_' + names[i], 'translation': [x - p[0], y - p[1], z - p[2]]}
        if i == 0: node['children'] = [3, 7, 8]
        elif i < 4: node['children'] = [i + 3]
        nodes.append(node)
    doc['nodes'] = nodes
    doc['scenes'] = [{'nodes': [0]}]
    doc['scene'] = 0

    joint_data, weight_data = [], []
    def smooth(a, b, value):
        t = max(0, min(1, (value - a) / (b - a)))
        return t * t * (3 - 2 * t)
    for x, y, z in positions:
        if z >= spine[0]: weights = {0: 1.0}
        elif z <= spine[-1]: weights = {4: 1.0}
        else:
            i = next(i for i in range(4) if spine[i] >= z >= spine[i + 1])
            t = smooth(0, 1, (spine[i] - z) / (spine[i] - spine[i + 1]))
            weights = {i: 1 - t, i + 1: t}
        fin = smooth(1.4, 3.0, abs(x)) * (1 - smooth(2.4, 4.0, abs(z - 1.2))) * (1 - smooth(-0.1, 0.6, y))
        if fin > 0.001:
            weights = {joint: weight * (1 - fin) for joint, weight in weights.items()}
            weights[5 if x < 0 else 6] = fin
        influences = [(j, w) for j, w in weights.items() if w > 0.00001]
        influences += [(0, 0)] * (4 - len(influences))
        total = sum(w for j, w in influences)
        joint_data.append(struct.pack('<HHHH', *(j for j, w in influences)))
        weight_data.append(struct.pack('<ffff', *(w / total for j, w in influences)))
    runtime_primitive['attributes']['JOINTS_0'] = accessor(b''.join(joint_data), 'VEC4', 5123, len(positions), target=34962)
    runtime_primitive['attributes']['WEIGHTS_0'] = accessor(b''.join(weight_data), 'VEC4', count=len(positions), target=34962)
    matrices = []
    for x, y, z in bone_positions:
        matrices.extend([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1])
    inverse_bind = accessor(struct.pack('<' + 'f' * len(matrices), *matrices), 'MAT4', count=7)
    doc['skins'] = [{'name': 'Great white swim rig', 'skeleton': 2, 'joints': list(range(2, 9)), 'inverseBindMatrices': inverse_bind}]

    # Closed 2.4-second loop: growing lateral amplitude, phase lag toward tail.
    duration, frames = 2.4, 49
    times = [i * duration / (frames - 1) for i in range(frames)]
    time_id = accessor(struct.pack('<' + 'f' * frames, *times), 'SCALAR', count=frames, minimum=[0], maximum=[duration])
    amplitudes = [0.003, 0.012, 0.035, 0.085, 0.16, 0.012, -0.012]
    phases = [0, -0.45, -0.9, -1.35, -1.8, 0.6, 0.6]
    animation = {'name': 'Great white steady cruise', 'samplers': [], 'channels': []}
    for i, amplitude in enumerate(amplitudes):
        rotations = []
        for time in times:
            angle = amplitude * math.sin(2 * math.pi * time / duration + phases[i])
            axis = (0, 1, 0) if i < 5 else (0, 0, 1)
            rotations.extend([axis[0] * math.sin(angle / 2), axis[1] * math.sin(angle / 2), axis[2] * math.sin(angle / 2), math.cos(angle / 2)])
        output_id = accessor(struct.pack('<' + 'f' * len(rotations), *rotations), 'VEC4', count=frames)
        animation['samplers'].append({'input': time_id, 'output': output_id, 'interpolation': 'LINEAR'})
        animation['channels'].append({'sampler': i, 'target': {'node': i + 2, 'path': 'rotation'}})
    doc['animations'] = [animation]

    base_images = {doc['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in doc['materials']}
    assert all(m.get('alphaMode', 'OPAQUE') == 'OPAQUE' for m in doc['materials'])
    with tempfile.TemporaryDirectory() as temp:
        for i, image in enumerate(doc['images']):
            v = original['bufferViews'][image['bufferView']]
            incoming, outgoing = Path(temp) / f'source-{i}.png', Path(temp) / f'texture-{i}.jpg'
            incoming.write_bytes(source_bin[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
            subprocess.run(['sips', '-Z', '1024' if i in base_images else '512', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', str(incoming), '--out', str(outgoing)], check=True, stdout=subprocess.DEVNULL)
            image['bufferView'] = view(outgoing.read_bytes())
            image['mimeType'] = 'image/jpeg'
    doc['asset']['extras'] = {'source': 'models/' + filename, 'forward': '+Z', 'lengthFt': length,
        'staticRestPose': False, 'rig': '5-segment spine + paired pectoral stabilizers', 'swimPeriodSeconds': duration}
    doc['buffers'] = [{'byteLength': len(output)}]
    encoded = json.dumps(doc, separators=(',', ':')).encode()
    encoded += b' ' * (-len(encoded) % 4)
    output.extend(b'\0' * (-len(output) % 4))
    glb = struct.pack('<III', 0x46546c67, 2, 28 + len(encoded) + len(output)) + struct.pack('<II', len(encoded), 0x4e4f534a) + encoded + struct.pack('<II', len(output), 0x004e4942) + output
    folder = root / 'assets/models'
    (folder / 'great-white.glb').write_bytes(glb)
    (folder / 'great-white.js').write_text('/* file:// compatibility; hosted pages use the rigged GLB. */\nwindow.MEG_GREAT_WHITE_G64="' + base64.b64encode(glb).decode() + '";\n')
    print(f'great-white: {len(raw):,} → {len(glb):,} bytes; 7 joints, looping swim; source preserved')
