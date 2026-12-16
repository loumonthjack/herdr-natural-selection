"""Short terminal field notes for the Natural Selection demo."""
from sys import argv

def paint(s,style):
    return f'\033[{style}m{s}\033[0m'

def note(text):
    print('   ' + text)

note('')
note(paint('NATURAL SELECTION', '1;36')+paint('   /   FIELD NOTES      01', '34'))
note(paint('─'*51, '34'))
note('')
if len(argv)==1:
    note(paint('One shape has no number.', '1'))
    note('')
    note('The numbers around the atom belong to tabs.')
    note('Find the painted egg above tab 2.')
    note('')
    note(paint('←   Click the egg or the DNA strand to hatch it.', '1;36'))
else:
    wing = [
        "            g   ",
        "              g ",
        "  ooooo       g ",
        "  dhlmmooo     g",
        "  dhlmmmmmooo  g",
        "  dhlmmmmmmmmoo ",
        "  dhlmmbbbmmmmlb",
        "   dlmbgggbmmmlg",
        "   dmmbgwgbmmmhg",
        "    dmbgggbmmlhg",
        "     dmbbbmmllhg",
        "      dmmmllhhhg",
        "       ddhhhhhhg",
        "     lhlllddddlg",
        "     llmmmlmmhlg",
        "     dlmggmmhlhg",
        "      lhmmmhlhd ",
        "       dlhlhhd  ",
        "        dhhhd   ",
        "        dhld    ",
        "        dhld    ",
        "       dhld     ",
        "      lhd       ",
        "    lhd         ",
    ]
    colors={'o':(188,111,117),'l':(184,246,205),'m':(116,227,194),'h':(72,189,171),'g':(254,196,116),'b':(63,55,86),'w':(22,41,60),'d':(45,140,148)}
    def pixel(a,b):
        if a==b==' ':return ' '
        c,d=colors.get(a),colors.get(b)
        rgb=lambda color:';'.join(map(str,color))
        if c and d:return paint('▀',f'38;2;{rgb(c)};48;2;{rgb(d)}')
        return paint('▀' if c else '▄',f'38;2;{rgb(c or d)}')
    right={2:paint('Luna moth','1;36'),3:paint('Actias luna','3'),6:'Click the helix',7:'to change its flight.',9:paint('Fly · Land · Wake','1;33')}
    for i in range(0,len(wing),2):
        a,b=[w+w[-2::-1] for w in wing[i:i+2]]
        note(''.join(pixel(x,y) for x,y in zip(a,b))+'    '+right.get(i//2,''))
note('')
