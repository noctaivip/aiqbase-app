(()=>{'use strict';
/* QRCode for JavaScript, copyright (c) 2009 Kazuhiko Arase; MIT.
   Vendored from qrcode-terminal 0.12.0, see QR-LICENSE.txt. */
const aiqQR=(()=>{const modules={"./QR8bitByte":function(module,exports,require){
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

},
"./QRBitBuffer":function(module,exports,require){
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

},
"./QRErrorCorrectLevel":function(module,exports,require){
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


},
"./QRMaskPattern":function(module,exports,require){
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

},
"./QRMath":function(module,exports,require){
var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

},
"./QRMode":function(module,exports,require){
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

},
"./QRPolynomial":function(module,exports,require){
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}
	
		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

},
"./QRRSBlock":function(module,exports,require){
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],
	
	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4		
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],
	
	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],
	
	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],
	
	// 7		
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],
	
	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],
	
	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],
	
	// 10		
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

},
"./QRUtil":function(module,exports,require){
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        // LEVEL1
        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4
        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

},
"./index":function(module,exports,require){
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of 
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;
	
		// vertical		
		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}
	
		// horizontal
		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}
	
		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

}},cache={};function load(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,load);return m.exports;}const QR=load('./index');return function(uri){const q=new QR(-1,load('./QRErrorCorrectLevel').M);q.addData(uri);q.make();const n=q.getModuleCount();let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="'+path+'"/></svg>';};})();

const $=id=>document.getElementById(id),el=(tag,text,cls)=>{let x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};const status=t=>$('status').textContent=t||'';let session=null,config=null,busy=false,timer=null,version=0,mfaFactor=null,resetMode=false,mfaPending=false;
function clearSetup(){ $('mfaSetup').hidden=true;$('mfaQR').hidden=true;$('mfaQR').removeAttribute('src');$('mfaSecret').textContent='';$('mfaLabel').textContent='';}
function mfaFeedback(message,error=false){const e=$('mfaFeedback');e.textContent=message||'';e.classList.toggle('mfa-error',error);}
const labels={available:'Доступно',invited:'Приглашение отправлено',accepted:'Участие подтверждено',signed:'Договор подписан',paid:'Оплата подтверждена',registered:'Юридически оформлено'};const money=n=>'$'+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const uzs=n=>n==null?'—':new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n)+' сум';const pct=n=>n==null?'—':String(n)+'%';const amountOK=v=>/^[0-9]{1,15}([.][0-9]{1,2})?$/.test(v)&&Number(v)>0;
function validSnapshot(d){return d?.api_version===7&&d.admin===true&&d.round&&Array.isArray(d.slots)&&d.slots.length===5&&d.slots.every(x=>typeof x.template_ready==='boolean')}
const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};function headers(token){return {'apikey':config.key,'Authorization':'Bearer '+token,'Content-Type':'application/json'}}
function logout(text){closeShare();closeSettings();setResetMode(false);version++;session=null;config=null;clearTimeout(timer);$('app').hidden=true;$('mfa').hidden=true;$('login').hidden=false;mfaFactor=null;mfaPending=false;clearSetup();$('mfaRestart').hidden=true;$('mfaCode').value='';$('mfaForm').hidden=true;mfaFeedback('');for(const id of ['metrics','slots','events'])$(id).replaceChildren();$('operationLog').open=false;$('eventCount').textContent='';$('password').value='';status(text)}
async function request(path,opts={}){const v=version;const controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),15000);let result;try{result=await fetch(config.url+path,{...opts,cache:'no-store',signal:controller.signal})}catch(e){throw Error(e.name==='AbortError'?'Сервер не ответил за 15 секунд. Попробуйте снова.':'Не удалось подключиться к серверу. Проверьте интернет и повторите вход.')}finally{clearTimeout(deadline)};if(v!==version)throw Error('Сессия изменилась');if(!result.ok){let msg='Ошибка сервера ('+result.status+')';let errorCode='';try{const j=await result.json();errorCode=String(j.error_code||j.code||'');msg=String(j.message||j.msg||j.error_description||j.error||msg).slice(0,200)}catch{}if(result.status===401&&session){logout('Сессия истекла. Войдите снова.');throw Error('Сессия истекла')}const err=Error(msg);err.code=errorCode;err.httpStatus=result.status;throw err}return result}
async function rpc(action,payload={}){if(!session)throw Error('Войдите в аккаунт');const r=await request('/rest/v1/rpc/aiq_investment_registry_v1',{method:'POST',headers:headers(session.access_token),body:JSON.stringify({p_action:action,p_payload:payload})});return r.json()}
async function login(ev){ev.preventDefault();if(busy)return;const b=$('loginButton')||$('loginForm').querySelector('button');if(!b)return;busy=true;b.disabled=true;b.textContent='Вход…';status('Проверяем email и пароль…');try{const key='sb_publishable_ikId93-UXJW7s9mfJ3RnQw_v0_dBKbV';config={url:'https://rnidgyicbocrlrhofnzv.supabase.co',key};const r=await request('/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('password').value})});session=await r.json();$('password').value='';$('login').hidden=true;await startMFA()}catch(err){logout(err.message||'Не удалось войти')}finally{busy=false;b.disabled=false;b.textContent='Войти'}}
function claims(){try{const x=session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(x.padEnd(Math.ceil(x.length/4)*4,'=')))}catch{return {}}}
async function openAdmin(){if(claims().aal!=='aal2')throw Error('Требуется второй фактор');const data=await rpc('admin_snapshot');if(!validSnapshot(data))throw Error('Нет доступа или сервер не соответствует реестру .');$('mfa').hidden=true;clearSetup();$('mfaRestart').hidden=true;$('mfaCode').value='';$('mfaForm').hidden=true;$('app').hidden=false;render(data);status('');schedule()}
async function ownFactors(){const r=await request('/auth/v1/user',{headers:headers(session.access_token)});const u=await r.json();return (u.factors||[]).filter(f=>f.factor_type==='totp')}
async function startMFA(){if(claims().aal==='aal2'){await openAdmin();return}const factors=await ownFactors();const verified=factors.find(f=>f.status==='verified');const pending=factors.find(f=>f.status==='unverified'&&String(f.friendly_name||'').startsWith('AIQ Base Admin'));mfaFactor=(verified||pending)?.id||null;mfaPending=!!pending&&!verified;clearSetup();$('mfa').hidden=false;$('mfaEnroll').hidden=!!mfaFactor;$('mfaForm').hidden=!mfaFactor;$('mfaRestart').hidden=!mfaPending;mfaFeedback(mfaPending?'Если вы уже добавили эту запись, введите её код. Иначе начните настройку заново.':'');status(mfaFactor?'Введите код из приложения-аутентификатора.':'Настройте TOTP только для выделенного аккаунта администратора.');}
async function createFactor(){
 const name='AIQ Base Admin '+crypto.randomUUID().slice(0,8);
 const r=await request('/auth/v1/factors',{method:'POST',headers:headers(session.access_token),body:JSON.stringify({factor_type:'totp',friendly_name:name})});
 const d=await r.json();if(!d.id||!d.totp?.secret)throw Error('Не удалось создать TOTP');
 mfaFactor=d.id;mfaPending=true;$('mfaSecret').textContent=d.totp.secret;$('mfaLabel').textContent='Новая запись: '+name;$('mfaSetup').hidden=false;
 const secret=String(d.totp.secret).trim().toUpperCase();
 if(!/^[A-Z2-7]{16,128}={0,6}$/.test(secret))throw Error('Сервер вернул неверный формат ключа TOTP');
 const uri='otpauth://totp/'+encodeURIComponent('AIQ Base:'+name)+'?secret='+encodeURIComponent(secret)+'&issuer=AIQ%20Base&algorithm=SHA1&digits=6&period=30';
 const img=$('mfaQR');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(aiqQR(uri));img.hidden=false;
 img.onerror=()=>{mfaFeedback('QR не загрузился. Откройте ручной ввод ключа.',true);};
 $('mfaCode').value='';$('mfaForm').hidden=false;$('mfaEnroll').hidden=true;$('mfaRestart').hidden=false;
 mfaFeedback('');status('Отсканируйте QR один раз, затем введите код новой записи.');
}
async function enrollMFA(){if(busy||!session||mfaFactor)return;if(!confirm('Настроить второй фактор отдельного аккаунта администратора?'))return;busy=true;$('mfaEnroll').disabled=true;try{await createFactor()}catch(err){status(err.message);try{if(session)await startMFA()}catch{}}finally{busy=false;$('mfaEnroll').disabled=false}}
async function restartMFA(){
 if(busy||!session||!mfaPending)return;
 if(!confirm('Удалить только незавершённую настройку и создать новый QR-код? Подтверждённые факторы не удаляются.'))return;
 busy=true;$('mfaRestart').disabled=true;$('mfaVerify').disabled=true;$('mfaBack').disabled=true;
 try{const factors=await ownFactors();if(factors.some(f=>f.status==='verified'))throw Error('Уже есть подтверждённый фактор. Войдите повторно.');
 const pending=factors.filter(f=>f.status==='unverified'&&String(f.friendly_name||'').startsWith('AIQ Base Admin'));
 if(pending.length>1)throw Error('Обнаружено несколько незавершённых факторов. Обратитесь к администратору.');
 if(pending.length===1){await request('/auth/v1/factors/'+encodeURIComponent(pending[0].id),{method:'DELETE',headers:headers(session.access_token)});}
 mfaFactor=null;mfaPending=false;clearSetup();await createFactor();
 }catch(err){try{if(session)await startMFA()}catch{};mfaFeedback(err.message||'Не удалось начать настройку заново.',true);status(err.message||'Ошибка настройки');}
 finally{busy=false;$('mfaRestart').disabled=false;$('mfaVerify').disabled=false;$('mfaBack').disabled=false;}
}
async function verifyMFA(ev){ev.preventDefault();if(busy)return;if(!session||!mfaFactor){mfaFeedback('Сессия настройки отсутствует. Войдите снова.',true);return}const code=$('mfaCode').value.replace(/\s/g,'');if(!/^\d{6}$/.test(code)){mfaFeedback('Введите ровно шесть цифр.',true);$('mfaCode').focus();return}busy=true;const button=$('mfaVerify');button.disabled=true;button.textContent='Проверяем код…';$('mfaBack').disabled=true;$('mfaRestart').disabled=true;mfaFeedback('Отправляем код на сервер…');const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);let accepted=false;try{const base='/auth/v1/factors/'+encodeURIComponent(mfaFactor);const c=await request(base+'/challenge',{method:'POST',headers:headers(session.access_token),body:'{}',signal:controller.signal});const ch=await c.json();if(!ch.id)throw Error('Сервер не вернул запрос проверки');const r=await request(base+'/verify',{method:'POST',headers:headers(session.access_token),body:JSON.stringify({challenge_id:ch.id,code}),signal:controller.signal});const verified=await r.json();if(!verified.access_token)throw Error('Сервер не вернул MFA-сессию');session=verified;accepted=true;mfaPending=false;$('mfaCode').value='';clearSetup();$('mfaRestart').hidden=true;mfaFeedback('Код принят. Открываем панель…');await openAdmin()}catch(err){let msg;if(accepted){msg='Код принят, но панель не открылась: '+(err.message||'ошибка сервера')+'. Войдите повторно.';}else if(err.code==='mfa_verification_failed'||/invalid totp/i.test(err.message||'')){msg='Сервер отклонил код. '+(mfaPending?'Если новый код не принимается, нажмите «Настроить заново (новый QR-код)».':'Используйте актуальный код подтверждённого фактора.')+'';}else if(err.name==='AbortError'){msg='Сервер не ответил вовремя. Повторите с новым кодом.';}else{msg=err.message||'Не удалось подтвердить код.';}if(!$('mfa').hidden){mfaFeedback(msg,true);if(!accepted){$('mfaCode').value='';$('mfaCode').focus();}}status(msg)}finally{clearTimeout(timeout);busy=false;button.disabled=false;button.textContent='Подтвердить';$('mfaBack').disabled=false;$('mfaRestart').disabled=false}}
async function refresh(){if(!session||busy||document.hidden||$('app').hidden)return;busy=true;try{const data=await rpc('admin_snapshot');if(!validSnapshot(data))throw Error('Нет доступа или сервер не соответствует реестру .');render(data);status('')}catch(err){if(session)logout(err.message||'Доступ недоступен')}finally{busy=false}}
function schedule(){clearTimeout(timer);if(session&&!document.hidden&&!$('app').hidden)timer=setTimeout(async()=>{if(!$('slots').querySelector('details.assignment[open]'))await refresh();schedule()},15000)}
async function action(name,id,extra={},question){if(busy||!session)return;if(question&&!confirm(question))return;busy=true;try{const data=await rpc(name,{id,...extra});if(!validSnapshot(data))throw Error('Ответ API не соответствует реестру . Обновите данные перед повторной операцией.');render(data);status('Изменение сохранено на сервере. Проверьте обновлённый статус.')}catch(err){status(err.message||'Операция не выполнена')}finally{busy=false}}

function formControl(label,type='text',placeholder=''){const l=el('label',label),i=el('input');i.type=type;i.placeholder=placeholder;l.append(i);return [l,i]}
function checkbox(text){const l=el('label',undefined,'check-line'),i=el('input');i.type='checkbox';i.required=true;l.append(i,el('span',text));return [l,i]}
async function documentFile(id){if(busy||!session)return;busy=true;try{const d=await rpc('document',{id});const bytes=Uint8Array.from(atob(d.base64),c=>c.charCodeAt(0));const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==d.sha256)throw Error('Контрольная сумма не совпадает');const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));const link=el('a');link.href=url;link.download=d.filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}catch(e){status(e.message)}finally{busy=false}}
// Screen privacy only: never persist any name, email or payment data in local storage.
const privacyKey='aiq-registry-v08-screen-privacy';let maskPrefs={};try{maskPrefs=JSON.parse(localStorage.getItem(privacyKey)||'{}')||{}}catch{}
function masked(id){return maskPrefs[id]!==false}
function setMask(id,value){maskPrefs[id]=value;try{localStorage.setItem(privacyKey,JSON.stringify(maskPrefs))}catch{}}
function privacyToggle(id,change){const [l,i]=checkbox('Конфиденциально · скрыть личные данные');i.required=false;i.checked=masked(id);i.onchange=()=>{setMask(id,i.checked);change?.(i.checked)};return [l,i]}
let shareDialog=null;
function closeShare(){if(shareDialog){shareDialog.remove();shareDialog=null}}
async function shareRPC(action,id){const r=await request('/rest/v1/rpc/aiq_investment_share_v1',{method:'POST',headers:headers(session.access_token),body:JSON.stringify({p_action:action,p_id:id})});return r.json()}
async function shareAgreement(id){if(busy||!session)return;closeShare();if(!confirm('Создать ссылку на оригинальный шаблон '+id+' на 24 часа? Любой, кому передадут ссылку, сможет скачать документ, содержащий данные основателя. Предыдущая ссылка для этой позиции будет отозвана.'))return;busy=true;try{const data=await shareRPC('create',id);if(!/^[a-f0-9]{64}$/.test(data.token||'')||data.id!==id)throw Error('Не удалось получить ссылку');const url=config.url+'/functions/v1/aiq-agreement-share?t='+data.token;const text='AIQ Base — соглашение '+id+' (электронный шаблон, не подписанный оригинал). Ссылка действует 24 часа.';const d=el('dialog',undefined,'share-dialog');shareDialog=d;const close=btn('Закрыть',closeShare,'secondary');const tg=el('a','Telegram','share-option');tg.href='https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text);tg.target='_blank';tg.rel='noopener noreferrer';const wa=el('a','WhatsApp','share-option');wa.href='https://wa.me/?text='+encodeURIComponent(text+'\n'+url);wa.target='_blank';wa.rel='noopener noreferrer';const result=el('p');const field=el('input');field.readOnly=true;field.value=url;field.setAttribute('aria-label','Временная ссылка на соглашение');const copy=btn('Скопировать ссылку',async()=>{try{await navigator.clipboard.writeText(url);result.textContent='Ссылка скопирована.'}catch{field.focus();field.select();result.textContent='Нажмите Ctrl+C, чтобы скопировать ссылку.'}},'secondary');const revoke=btn('Отозвать ссылку',async()=>{if(busy||!session)return;if(!confirm('Отключить все действующие ссылки для '+id+'?'))return;busy=true;try{await shareRPC('revoke',id);closeShare();status('Ссылка отозвана.')}catch(e){result.textContent=e.message}finally{busy=false}},'secondary');d.append(el('h2','Поделиться · '+id),el('p','Ссылка на неизменённый шаблон DOCX. Действует до '+new Date(data.expires_at).toLocaleString('ru-RU')+'. Не пересылайте её посторонним.'),tg,wa,field,copy,el('small','SHA-256: '+data.sha256,'share-hash'),result,revoke,close);d.addEventListener('cancel',ev=>{ev.preventDefault();closeShare()});document.body.append(d);d.showModal()}catch(e){status(e.message)}finally{busy=false}}
async function revokeShare(id){if(busy||!session||!confirm('Отозвать действующую ссылку на '+id+'?'))return;busy=true;try{await shareRPC('revoke',id);status('Ссылка отозвана.')}catch(e){status(e.message)}finally{busy=false}}
function docActions(x){const row=el('div',undefined,'document-actions');row.append(btn('Открыть соглашение',()=>documentFile(x.id),'secondary'),btn('Поделиться',()=>shareAgreement(x.id),'secondary'));const box=el('div');box.append(row,btn('Отозвать ссылку',()=>revokeShare(x.id),'quiet'));return box}
function confirmedInfo(c,x){const privateBox=el('div');const [l]=privacyToggle(x.id,draw);c.append(l,privateBox);function draw(){privateBox.replaceChildren();if(masked(x.id)){privateBox.append(el('p','Личные данные скрыты','privacy-note'));return}privateBox.append(el('h2',x.surname+' '+x.first_name),el('p',x.email,'email'));if(x.amount_uzs!=null)privateBox.append(el('p',(x.status==='reserved'?'Согласованная сумма: ':'Подтверждённая сумма: ')+uzs(x.amount_uzs)));if(['Наличными','Банковским переводом'].includes(x.payment_note))privateBox.append(el('p','Способ оплаты: '+x.payment_note))}draw();c.append(el('p',x.linked?'Кабинет открыт для подтверждённого аккаунта':'Ожидается вход с подтверждённым email'),el('p',x.seen_at?'Кабинет открыт инвестором':'Кабинет ещё не открыт инвестором'),el('small','Закреплено '+new Date(x.confirmed_at).toLocaleString('ru-RU')))}
function assignForm(x,live){const f=el('form');const fields={};for(const [key,label,type,placeholder] of [['surname','Фамилия','text','Фамилия инвестора'],['first_name','Имя','text','Имя инвестора'],['email','Email аккаунта AIQ Base','email','Email инвестора']]){const [l,i]=formControl(label,type,placeholder);i.required=true;i.maxLength=key==='email'?254:100;fields[key]=i;f.append(l)}const [amountLabel,amount]=formControl('Фактическая сумма по договору, сум');amount.inputMode='decimal';amount.required=true;fields.amount_uzs=amount;f.append(amountLabel);const methodLabel=el('label','Способ оплаты');const method=el('select');for(const [value,label] of [['','Выберите способ оплаты'],['Наличными','Наличными'],['Банковским переводом','Банковским переводом']]){const opt=el('option',label);opt.value=value;method.append(opt)}method.required=true;fields.payment_note=method;methodLabel.append(method);f.append(methodLabel);const [l1,signed]=checkbox('Бумажное соглашение подписано');const [l2,paid]=checkbox('Полная оплата получена и проверена');const [l3]=privacyToggle(x.id);paid.disabled=true;f.append(l1,l2,el('small','Галочка оплаты станет доступной после открытия кабинета инвестором.'),l3);const b=el('button','Разрешить оплату и закрепить');b.type='submit';b.disabled=!live;if(!live)f.append(el('p','Новый серверный порядок оплаты ещё не активирован.','assignment-note'));f.append(b);f.onsubmit=ev=>{ev.preventDefault();if(!live)return;const v=Object.fromEntries(Object.entries(fields).map(([k,i])=>[k,i.value.trim()]));if(!amountOK(v.amount_uzs)){status('Укажите корректную сумму в сумах.');return}if(!signed.checked){status('Подтвердите подписание бумажного соглашения.');return}action('reserve_position',x.id,{...v,paper_signed:true,fully_paid:false},`Разрешить оплату по ${x.id}${masked(x.id)?' для указанного инвестора':' для '+v.surname+' '+v.first_name+' ('+v.email+')'}? Получение денег пока не подтверждается.`)};return f}
function assignmentPanel(x,live){const d=el('details',undefined,'assignment');d.append(el('summary','Добавить инвестора'),el('p','Укажите имя, фамилию и email действующего аккаунта AIQ Base. Закрепляйте после подписания соглашения, до передачи денег. Инвестор должен открыть кабинет в своём аккаунте.','assignment-intro'),assignForm(x,live));return d}
function paymentPanel(x,live){const d=el('details',undefined,'assignment');d.append(el('summary','Подтвердить получение оплаты'));const f=el('form');const [l,paid]=checkbox('Полная оплата получена и проверена');const b=el('button','Подтвердить оплату');b.type='submit';b.disabled=!live||!x.linked||!x.seen_at;paid.disabled=b.disabled;f.append(el('p',b.disabled?'Инвестор должен сначала открыть кабинет в своём аккаунте.':'Подтвердите только после фактического получения полной суммы по соглашению.'),l,b);f.onsubmit=ev=>{ev.preventDefault();if(b.disabled||!paid.checked){status('Подтвердите получение полной оплаты.');return}action('confirm_payment',x.id,{fully_paid:true,expected:x.confirmed_at},'Подтвердить фактическое получение полной суммы по '+x.id+'?')};d.append(f);return d}
function render(data){if(!validSnapshot(data))throw Error('Ответ API не соответствует реестру ');const slots=data.slots,r=data.round,m=$('metrics');m.replaceChildren();for(const [a,b] of [['Ориентир закрытых позиций',money(r.paid_reference_usd)+' / '+money(r.target_usd)],['Оплачено',`${r.paid_positions} из 5 позиций`],['Ожидают оплаты',String(r.reserved_positions||0)],['Будущая доля по соглашениям',`${r.paid_positions}% из 5%`],['Доступно',`${r.available_positions} из 5`]]){const c=el('div',undefined,'card metric');c.append(el('small',a),el('strong',b));m.append(c)}const root=$('slots');root.replaceChildren();for(const x of slots){const c=el('article',undefined,'card slot-card '+(x.status==='paid'?'slot-paid':'slot-available'));if(x.status==='paid'||x.status==='reserved'){const reset=btn('×',()=>cancelPosition(x),'slot-reset');reset.hidden=!resetMode;reset.setAttribute('aria-label','Отменить закрепление '+x.id);reset.title='Отменить закрепление';c.append(reset)}c.append(el('h2',x.id),el('span',x.status==='available'?'Доступно':x.status==='reserved'?'Разрешено к оплате':'Оплачено','tag'),el('p','1% будущей доли · ориентир $10 000'));if(x.template_ready)c.append(docActions(x));else c.append(el('p','Соглашение ещё не подготовлено. Запустите автоматическую настройку пяти соглашений из патча 07.'));if(x.status==='available'&&x.template_ready)c.append(assignmentPanel(x,data.production_enabled===true&&data.payment_workflow_version===2));if(x.status==='paid'||x.status==='reserved')confirmedInfo(c,x);if(x.status==='reserved')c.append(paymentPanel(x,data.production_enabled===true&&data.payment_workflow_version===2));root.append(c)}const events=$('events');events.replaceChildren();const actions={template:'Соглашение подготовлено',reserved:'Разрешено к оплате',confirmed:'Полная оплата подтверждена',linked:'Аккаунт привязан',seen:'Уведомление просмотрено',cancelled:'Закрепление отменено'};for(const x of data.events||[])events.append(el('div',`${x.slot_id} · ${actions[x.action]||x.action} · ${new Date(x.happened_at).toLocaleString('ru-RU')}`,'event'));if(!events.children.length)events.append(el('p','Пока нет операций.'));$('eventCount').textContent=String((data.events||[]).length)}
function setResetMode(value){resetMode=!!value;$('resetMode').checked=resetMode;for(const b of document.querySelectorAll('.slot-reset'))b.hidden=!resetMode;}
function closeSettings(){const d=$('settingsDialog');if(d?.open)d.close()}
function openSettings(){if(!session||$('app').hidden)return;$('resetMode').checked=resetMode;$('settingsDialog').showModal()}
async function cancelPosition(x){
 if(!session||busy||!resetMode||!['paid','reserved'].includes(x.status)||!x.confirmed_at)return;
 if(!confirm('Отменить закрепление '+x.id+'?\nДанные инвестора и отметки оплаты будут очищены, доступ к кабинету и ссылки на соглашение отозваны. Шаблон останется.\nПодтвердите только если сделка отменена или это исправление ошибочной записи; денежные и договорные обязательства урегулированы отдельно.'))return;
 busy=true;try{
 const r=await request('/rest/v1/rpc/aiq_investment_cancel_v1',{method:'POST',headers:headers(session.access_token),body:JSON.stringify({p_id:x.id,p_expected:x.confirmed_at,p_ack:true})});
 const data=await r.json();if(!validSnapshot(data))throw Error('Не удалось проверить ответ. Нажмите «Обновить» перед повторной операцией.');
 setMask(x.id,true);render(data);status(x.id+': закрепление отменено. Позиция свободна, доступ отозван.');
 }catch(e){status(e.message||'Отмена не выполнена. Обновите данные.')}finally{busy=false}
}
$('loginForm').addEventListener('submit',login);$('loginForm').addEventListener('invalid',()=>status('Проверьте email и пароль.'),true);
$('settings').onclick=openSettings;$('settingsClose').onclick=closeSettings;$('resetMode').onchange=ev=>setResetMode(ev.target.checked);

$('mfaEnroll').onclick=enrollMFA;$('mfaRestart').onclick=restartMFA;$('mfaForm').addEventListener('submit',verifyMFA);$('mfaBack').onclick=()=>{$('logout').click()};$('refresh').onclick=refresh;$('logout').onclick=async()=>{const s=session,c=config;logout('Вы вышли.');if(s&&c)try{await fetch(c.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+s.access_token}})}catch{}};document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else{if(!$('slots').querySelector('details.assignment[open]'))refresh();schedule()}});let installPrompt;window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installPrompt=ev;$('install').hidden=false});$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true}};if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
