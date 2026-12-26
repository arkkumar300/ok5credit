
import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import Modal from 'react-native-modal';
import {XCircle,Percent,CheckCircle} from 'lucide-react-native';

export default function SubscriptionModal({visible,onClose,onSubscribe,
}) {return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      animationIn="zoomIn"
      animationOut="zoomOut"
      backdropOpacity={0.6}
      useNativeDriver
      hideModalContentWhileAnimating
    >
      <View style={styles.subscriptionModal}>

        {/* Close Button */}
        <TouchableOpacity
          style={styles.subscriptionClose}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <XCircle size={24} color="#64748B" />
        </TouchableOpacity>

        {/* Premium Icon */}
        <View style={styles.subscriptionIcon}>
          <Percent size={32} color="#0A4D3C" />
        </View>

        {/* Title */}
        <Text style={styles.subscriptionTitle}>
          Unlock Premium Features!
        </Text>

        {/* Description */}
        <Text style={styles.subscriptionDescription}>
          Your account is currently on the Basic Plan.
          Subscribe to enjoy unlimited customer transactions
          and access all premium features.
        </Text>

        {/* Benefits */}
        <View style={styles.subscriptionBenefits}>
          {[
            'Unlimited Received Transactions',
            'Unlimited Given Transactions',
            'Manage Customer Accounts Easily',
            'Access All Premium Features',
          ].map((item, index) => (
            <View key={index} style={styles.benefitRow}>
              <CheckCircle size={18} color="#16A34A" />

              <Text style={styles.benefitText}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        {/* Subscribe Button */}
        <TouchableOpacity
          style={styles.subscribeButton}
          onPress={onSubscribe}
          activeOpacity={0.8}
        >
          <Text style={styles.subscribeButtonText}>
            Subscribe Now
          </Text>
        </TouchableOpacity>

        {/* Maybe Later */}
        <TouchableOpacity
          onPress={onClose}
          style={styles.maybeLaterButton}
          activeOpacity={0.7}
        >
          <Text style={styles.maybeLaterText}>
            Maybe Later
          </Text>
        </TouchableOpacity>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  subscriptionModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },

  subscriptionClose: {
    alignSelf: 'flex-end',
    padding: 4,
  },

  subscriptionIcon: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: '#E6F4EF',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 18,
  },

  subscriptionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0A4D3C',
    textAlign: 'center',
    marginBottom: 10,
  },

  subscriptionDescription: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 22,
  },

  subscriptionBenefits: {
    width: '100%',
    marginBottom: 25,
  },

  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },

  benefitText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
  },

  subscribeButton: {
    width: '100%',
    backgroundColor: '#0A4D3C',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },

  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  maybeLaterButton: {
    paddingVertical: 14,
  },

  maybeLaterText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
});
